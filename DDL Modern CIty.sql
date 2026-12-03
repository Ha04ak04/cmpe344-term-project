CREATE TABLE Users (
    UserID INT PRIMARY KEY,
    Username VARCHAR(50) NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    Email VARCHAR(100) UNIQUE NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    Usertype VARCHAR(20) NOT NULL CHECK (Usertype IN ('CITIZEN', 'WORKER', 'EMPLOYEE'))
);


CREATE TABLE Citizens (
    CitizenID INT PRIMARY KEY,
    UserID INT UNIQUE NOT NULL,
    FirstName VARCHAR(50) NOT NULL,
    LastName VARCHAR(50) NOT NULL,
    DateOfBirth DATE NOT NULL,
    Address VARCHAR(255),
    PhoneNumber VARCHAR(15),
    FOREIGN KEY (UserID) REFERENCES Users(UserID)
);


CREATE TABLE Workers (
    WorkerID INT PRIMARY KEY,
    UserID INT UNIQUE NOT NULL,
    FirstName VARCHAR(50) NOT NULL,
    LastName VARCHAR(50) NOT NULL,
    Department VARCHAR(50),
    HireDate DATE NOT NULL,
    Specialization VARCHAR(100) CHECK (Specialization IN ('ELECTRICIAN', 'PLUMBER', 'ROAD MAINTENANCE', 'STREET LIGHT MAINTENANCE', 'GARBAGE COLLECTION')),
    FOREIGN KEY (UserID) REFERENCES Users(UserID)
);


CREATE TABLE Employees (
    EmployeeID INT PRIMARY KEY,
    UserID INT UNIQUE NOT NULL,
    FirstName VARCHAR(50) NOT NULL,
    LastName VARCHAR(50) NOT NULL,
    Position VARCHAR(50),
    HireDate DATE NOT NULL,
    FOREIGN KEY (UserID) REFERENCES Users(UserID)
);


CREATE TABLE Complaints (
    ComplaintID INT PRIMARY KEY,
    CitizenID INT,
    WorkerID INT,
    EmployeeID INT,
    ComplaintText TEXT NOT NULL,
    Status VARCHAR(20) DEFAULT 'Pending' CHECK (Status IN ('Pending', 'In Progress', 'Resolved', 'Closed', 'Rejected')),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (CitizenID) REFERENCES Citizens(CitizenID),
    FOREIGN KEY (WorkerID) REFERENCES Workers(WorkerID),
    FOREIGN KEY (EmployeeID) REFERENCES Employees(EmployeeID)
);


CREATE TABLE Categories (
    CategoryID INT PRIMARY KEY,
    CategoryName VARCHAR(100) UNIQUE NOT NULL,
    Description VARCHAR(200)
);


CREATE TABLE ComplaintCategories (
    ComplaintID INT,
    CategoryID INT,
    PRIMARY KEY (ComplaintID, CategoryID),
    FOREIGN KEY (ComplaintID) REFERENCES Complaints(ComplaintID),
    FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID)
);


CREATE TABLE Repairs (
    RepairID INT PRIMARY KEY,
    ComplaintID INT,
    WorkerID INT NOT NULL,
    RepairDescription TEXT NOT NULL,
    Status VARCHAR(20) DEFAULT 'Pending' CHECK (Status IN ('Pending', 'In Progress', 'Completed', 'Cancelled')),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (ComplaintID) REFERENCES Complaints(ComplaintID),
    FOREIGN KEY (WorkerID) REFERENCES Workers(WorkerID)
);