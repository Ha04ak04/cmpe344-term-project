-- Link auth accounts
ALTER TABLE public."Users"
ADD COLUMN IF NOT EXISTS "AuthUserID" UUID UNIQUE;

-- Admin employees
CREATE TABLE IF NOT EXISTS public."SystemAdmins" (
    "EmployeeID" INT PRIMARY KEY,
    FOREIGN KEY ("EmployeeID")
        REFERENCES public."Employees"("EmployeeID")
        ON DELETE CASCADE
);


-- Get current user
CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS INT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT "UserID"
    FROM public."Users"
    WHERE "AuthUserID" = auth.uid()
    LIMIT 1;
$$;


-- Get citizen ID
CREATE OR REPLACE FUNCTION public.current_citizen_id()
RETURNS INT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT "CitizenID"
    FROM public."Citizens"
    WHERE "UserID" = public.current_app_user_id()
    LIMIT 1;
$$;


-- Get worker ID
CREATE OR REPLACE FUNCTION public.current_worker_id()
RETURNS INT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT "WorkerID"
    FROM public."Workers"
    WHERE "UserID" = public.current_app_user_id()
    LIMIT 1;
$$;


-- Check employee role
CREATE OR REPLACE FUNCTION public.is_employee()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public."Employees"
        WHERE "UserID" = public.current_app_user_id()
    );
$$;


-- Check admin role
CREATE OR REPLACE FUNCTION public.is_admin_employee()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public."SystemAdmins" A
        JOIN public."Employees" E
            ON E."EmployeeID" = A."EmployeeID"
        WHERE E."UserID" = public.current_app_user_id()
    );
$$;


-- Enable row security
ALTER TABLE public."Users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Citizens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Workers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Employees" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Complaints" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ComplaintCategories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Repairs" ENABLE ROW LEVEL SECURITY;


-- Give table permissions
GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT ON
    public."Users",
    public."Citizens",
    public."Workers",
    public."Employees",
    public."Complaints",
    public."Categories",
    public."ComplaintCategories",
    public."Repairs"
TO authenticated;

GRANT INSERT, UPDATE, DELETE ON
    public."Citizens",
    public."Workers",
    public."Employees",
    public."Complaints",
    public."Categories",
    public."ComplaintCategories",
    public."Repairs"
TO authenticated;


-- Users access
CREATE POLICY "Users can view their own account"
ON public."Users"
FOR SELECT TO authenticated
USING (
    "UserID" = public.current_app_user_id()
    OR public.is_employee()
);


-- Citizens access
CREATE POLICY "View citizens"
ON public."Citizens"
FOR SELECT TO authenticated
USING (
    "UserID" = public.current_app_user_id()
    OR public.is_employee()
);

CREATE POLICY "Employees manage citizens"
ON public."Citizens"
FOR ALL TO authenticated
USING (
    public.is_employee()
)
WITH CHECK (
    public.is_employee()
);


-- Workers access
CREATE POLICY "View workers"
ON public."Workers"
FOR SELECT TO authenticated
USING (
    "UserID" = public.current_app_user_id()
    OR public.is_employee()
);

CREATE POLICY "Employees manage workers"
ON public."Workers"
FOR ALL TO authenticated
USING (
    public.is_employee()
)
WITH CHECK (
    public.is_employee()
);


-- Employees access
CREATE POLICY "View employees"
ON public."Employees"
FOR SELECT TO authenticated
USING (
    "UserID" = public.current_app_user_id()
    OR public.is_employee()
);

CREATE POLICY "Admin manages employees"
ON public."Employees"
FOR ALL TO authenticated
USING (
    public.is_admin_employee()
)
WITH CHECK (
    public.is_admin_employee()
);


-- Complaints access
CREATE POLICY "View allowed complaints"
ON public."Complaints"
FOR SELECT TO authenticated
USING (
    public.is_employee()
    OR "CitizenID" = public.current_citizen_id()
    OR "WorkerID" = public.current_worker_id()
);

CREATE POLICY "Create complaints"
ON public."Complaints"
FOR INSERT TO authenticated
WITH CHECK (
    (
        "CitizenID" = public.current_citizen_id()
        AND public.current_citizen_id() IS NOT NULL
    )
    OR public.is_employee()
);

CREATE POLICY "Update complaints"
ON public."Complaints"
FOR UPDATE TO authenticated
USING (
    public.is_employee()
    OR "WorkerID" = public.current_worker_id()
)
WITH CHECK (
    public.is_employee()
    OR "WorkerID" = public.current_worker_id()
);

CREATE POLICY "Admin deletes complaints"
ON public."Complaints"
FOR DELETE TO authenticated
USING (
    public.is_admin_employee()
);


-- Categories access
CREATE POLICY "View categories"
ON public."Categories"
FOR SELECT TO authenticated
USING (TRUE);

CREATE POLICY "Employees manage categories"
ON public."Categories"
FOR ALL TO authenticated
USING (
    public.is_employee()
)
WITH CHECK (
    public.is_employee()
);


-- Complaint categories access
CREATE POLICY "View complaint categories"
ON public."ComplaintCategories"
FOR SELECT TO authenticated
USING (
    public.is_employee()
    OR EXISTS (
        SELECT 1
        FROM public."Complaints" C
        WHERE C."ComplaintID" =
            "ComplaintCategories"."ComplaintID"
        AND (
            C."CitizenID" = public.current_citizen_id()
            OR C."WorkerID" = public.current_worker_id()
        )
    )
);

CREATE POLICY "Create complaint categories"
ON public."ComplaintCategories"
FOR INSERT TO authenticated
WITH CHECK (
    public.is_employee()
    OR EXISTS (
        SELECT 1
        FROM public."Complaints" C
        WHERE C."ComplaintID" =
            "ComplaintCategories"."ComplaintID"
        AND C."CitizenID" = public.current_citizen_id()
    )
);

CREATE POLICY "Update complaint categories"
ON public."ComplaintCategories"
FOR UPDATE TO authenticated
USING (
    public.is_employee()
)
WITH CHECK (
    public.is_employee()
);

CREATE POLICY "Delete complaint categories"
ON public."ComplaintCategories"
FOR DELETE TO authenticated
USING (
    public.is_employee()
);


-- Repairs access
CREATE POLICY "View allowed repairs"
ON public."Repairs"
FOR SELECT TO authenticated
USING (
    public.is_employee()
    OR "WorkerID" = public.current_worker_id()
    OR EXISTS (
        SELECT 1
        FROM public."Complaints" C
        WHERE C."ComplaintID" = "Repairs"."ComplaintID"
        AND C."CitizenID" = public.current_citizen_id()
    )
);

CREATE POLICY "Create repairs"
ON public."Repairs"
FOR INSERT TO authenticated
WITH CHECK (
    public.is_employee()
    OR "WorkerID" = public.current_worker_id()
);

CREATE POLICY "Update repairs"
ON public."Repairs"
FOR UPDATE TO authenticated
USING (
    public.is_employee()
    OR "WorkerID" = public.current_worker_id()
)
WITH CHECK (
    public.is_employee()
    OR "WorkerID" = public.current_worker_id()
);

CREATE POLICY "Admin deletes repairs"
ON public."Repairs"
FOR DELETE TO authenticated
USING (
    public.is_admin_employee()
);


-- Function access
GRANT EXECUTE ON FUNCTION public.current_app_user_id()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.current_citizen_id()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.current_worker_id()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_employee()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin_employee()
TO authenticated;


-- Give admin access to one employee
INSERT INTO public."SystemAdmins" ("EmployeeID")
VALUES (1001);


-- Link user account
UPDATE public."Users"
SET "AuthUserID" = 'PUT-AUTH-USER-UUID-HERE'
WHERE "UserID" = 1;