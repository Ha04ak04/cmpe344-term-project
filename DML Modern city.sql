

INSERT INTO Users (UserID, Username, PasswordHash, Email, Usertype) VALUES
(2924, 'ahmed48', '2924', 'ahmed48@example.com', 'CITIZEN'),
(1509, 'sara91', '1509', 'sara91@example.com', 'CITIZEN'),
(5606, 'mohammed74', '5606', 'mohammed74@example.com', 'CITIZEN'),
(5112, 'lina87', '5112', 'lina87@example.com', 'CITIZEN'),
(4757, 'omar35', '4757', 'omar35@example.com', 'CITIZEN'),
(3386, 'mariam29', '3386', 'mariam29@example.com', 'CITIZEN'),
(2779, 'yousef57', '2779', 'yousef57@example.com', 'CITIZEN'),
(2524, 'noor30', '2524', 'noor30@example.com', 'CITIZEN'),
(8012, 'khaled79', '8012', 'khaled79@example.com', 'CITIZEN'),
(1620, 'huda77', '1620', 'huda77@example.com', 'CITIZEN'),
(1588, 'ali10', '1588', 'ali10@example.com', 'CITIZEN'),
(2635, 'dana86', '2635', 'dana86@example.com', 'CITIZEN'),
(4682, 'rami51', '4682', 'rami51@example.com', 'CITIZEN'),
(4911, 'layla72', '4911', 'layla72@example.com', 'CITIZEN'),
(9379, 'tariq12', '9379', 'tariq12@example.com', 'CITIZEN'),
(1534, 'salma24', '1534', 'salma24@example.com', 'CITIZEN'),
(4357, 'zaid56', '4357', 'zaid56@example.com', 'CITIZEN'),
(7973, 'farah49', '7973', 'farah49@example.com', 'CITIZEN'),
(4711, 'hassan40', '4711', 'hassan40@example.com', 'CITIZEN'),
(8459, 'maya17', '8459', 'maya17@example.com', 'CITIZEN'),

(5657, 'adam40', '5657', 'adam40@example.com', 'WORKER'),
(1206, 'rana82', '1206', 'rana82@example.com', 'WORKER'),
(3715, 'sami20', '3715', 'sami20@example.com', 'WORKER'),
(8024, 'jana20', '8024', 'jana20@example.com', 'WORKER'),
(6674, 'fadi72', '6674', 'fadi72@example.com', 'WORKER'),
(5652, 'nour18', '5652', 'nour18@example.com', 'WORKER'),
(3647, 'amir78', '3647', 'amir78@example.com', 'WORKER'),
(4627, 'reem26', '4627', 'reem26@example.com', 'WORKER'),
(6614, 'bilal26', '6614', 'bilal26@example.com', 'WORKER'),
(2774, 'dina94', '2774', 'dina94@example.com', 'WORKER'),
(2619, 'karim70', '2619', 'karim70@example.com', 'WORKER'),
(7324, 'leen80', '7324', 'leen80@example.com', 'WORKER'),

(2684, 'mahmoud31', '2684', 'mahmoud31@example.com', 'EMPLOYEE'),
(6981, 'yara43', '6981', 'yara43@example.com', 'EMPLOYEE'),
(6735, 'nasser77', '6735', 'nasser77@example.com', 'EMPLOYEE'),
(5433, 'rita87', '5433', 'rita87@example.com', 'EMPLOYEE'),
(1811, 'anas64', '1811', 'anas64@example.com', 'EMPLOYEE'),
(8627, 'aya37', '8627', 'aya37@example.com', 'EMPLOYEE'),
(9885, 'jad79', '9885', 'jad79@example.com', 'EMPLOYEE'),
(3145, 'malak98', '3145', 'malak98@example.com', 'EMPLOYEE');



INSERT INTO Citizens
(CitizenID, UserID, FirstName, LastName, DateOfBirth, Address, PhoneNumber)
VALUES
(507, 2924, 'Ahmed', 'Hamdan', '1984-12-07', 'Limassol', '99518373'),
(200, 1509, 'Sara', 'Saleh', '1978-08-17', 'Nicosia', '99359947'),
(685, 5606, 'Mohammed', 'Saleh', '1993-01-11', 'Larnaca', '99680828'),
(420, 5112, 'Lina', 'Khalil', '1977-01-08', 'Kyrenia', '99842225'),
(969, 4757, 'Omar', 'Mahmoud', '2002-01-03', 'Larnaca', '99446479'),
(763, 3386, 'Mariam', 'Omar', '1996-05-08', 'Larnaca', '99608993'),
(753, 2779, 'Yousef', 'Zein', '2004-12-05', 'Limassol', '99698782'),
(490, 2524, 'Noor', 'Omar', '2000-08-08', 'Nicosia', '99526833'),
(711, 8012, 'Khaled', 'Said', '1988-11-04', 'Limassol', '99471507'),
(316, 1620, 'Huda', 'Salem', '1976-12-15', 'Nicosia', '99806073'),
(841, 1588, 'Ali', 'Salem', '1985-12-13', 'Kyrenia', '99939482'),
(191, 2635, 'Dana', 'Nasser', '1992-04-07', 'Limassol', '99570405'),
(166, 4682, 'Rami', 'Mahmoud', '1989-05-06', 'Limassol', '99361941'),
(797, 4911, 'Layla', 'Taha', '1978-09-26', 'Nicosia', '99153045'),
(353, 9379, 'Tariq', 'Qasem', '1980-04-03', 'Limassol', '99526156'),
(911, 1534, 'Salma', 'Ali', '2003-07-07', 'Limassol', '99161483'),
(416, 4357, 'Zaid', 'Jaber', '1983-07-01', 'Famagusta', '99922157'),
(201, 7973, 'Farah', 'Taha', '1998-12-14', 'Paphos', '99921414'),
(358, 4711, 'Hassan', 'Younis', '1979-08-23', 'Kyrenia', '99299122'),
(223, 8459, 'Maya', 'Khalil', '1998-10-02', 'Paphos', '99668532');



INSERT INTO Workers
(WorkerID, UserID, FirstName, LastName, Department, HireDate, Specialization)
VALUES
(499, 5657, 'Adam', 'Zein', 'Water Services', '2017-01-11', 'GARBAGE COLLECTION'),
(394, 1206, 'Rana', 'Khalil', 'Sanitation', '2019-09-28', 'ELECTRICIAN'),
(574, 3715, 'Sami', 'Mousa', 'Maintenance', '2018-03-28', 'PLUMBER'),
(760, 8024, 'Jana', 'Zein', 'Sanitation', '2020-02-13', 'ELECTRICIAN'),
(964, 6674, 'Fadi', 'Zein', 'Sanitation', '2023-02-20', 'GARBAGE COLLECTION'),
(483, 5652, 'Nour', 'Mansour', 'Public Works', '2020-05-11', 'ROAD MAINTENANCE'),
(276, 3647, 'Amir', 'Jaber', 'Electricity', '2021-03-13', 'ELECTRICIAN'),
(489, 4627, 'Reem', 'Mahmoud', 'Sanitation', '2018-08-01', 'PLUMBER'),
(473, 6614, 'Bilal', 'Hamdan', 'Maintenance', '2019-05-17', 'PLUMBER'),
(324, 2774, 'Dina', 'Jaber', 'Sanitation', '2019-05-12', 'ROAD MAINTENANCE'),
(796, 2619, 'Karim', 'Hassan', 'Roads', '2025-11-20', 'GARBAGE COLLECTION'),
(383, 7324, 'Leen', 'Nasser', 'Electricity', '2018-11-10', 'ELECTRICIAN');



INSERT INTO Employees
(EmployeeID, UserID, FirstName, LastName, Position, HireDate)
VALUES
(828, 2684, 'Mahmoud', 'Nasser', 'Complaint Manager', '2024-12-04'),
(809, 6981, 'Yara', 'Omar', 'Operations Officer', '2025-05-09'),
(773, 6735, 'Nasser', 'Farouk', 'Department Supervisor', '2019-06-23'),
(183, 5433, 'Rita', 'Khalil', 'Service Coordinator', '2020-08-17'),
(733, 1811, 'Anas', 'Farouk', 'City Officer', '2022-11-03'),
(760, 8627, 'Aya', 'Nasser', 'Maintenance Manager', '2021-01-02'),
(285, 9885, 'Jad', 'Jaber', 'Support Officer', '2018-05-21'),
(656, 3145, 'Malak', 'Taha', 'Field Supervisor', '2022-12-18');



INSERT INTO Categories
(CategoryID, CategoryName, Description)
VALUES
(30, 'Road Damage', 'Potholes and damaged road surfaces'),
(68, 'Electricity', 'Power supply and electrical faults'),
(10, 'Water Supply', 'Water leakage and supply problems'),
(43, 'Garbage', 'Waste collection and disposal'),
(74, 'Street Lighting', 'Broken or inactive street lights'),
(32, 'Public Parks', 'Damaged parks and public spaces'),
(23, 'Traffic Signals', 'Traffic light and signal faults'),
(90, 'Drainage', 'Blocked drains and flooding');



INSERT INTO Complaints
(ComplaintID, CitizenID, WorkerID, EmployeeID, ComplaintText, Status)
VALUES
(5110, 507, 394, 809, 'The road surface is damaged near the school.', 'In Progress'),
(3777, 200, NULL, 760, 'The road surface is damaged near the school.', 'Rejected'),
(8673, 969, 276, 773, 'The traffic signal is not functioning correctly.', 'Pending'),
(7316, 191, NULL, 828, 'Garbage bins have not been emptied.', 'Resolved'),
(5522, 490, 796, 809, 'The road surface is damaged near the school.', 'Resolved'),
(4698, 797, 324, 773, 'Water is leaking from an underground pipe.', 'In Progress'),
(6413, 763, NULL, 285, 'Water is leaking from an underground pipe.', 'Pending'),
(2016, 841, NULL, 285, 'The traffic signal is not functioning correctly.', 'In Progress'),
(4852, 763, NULL, 809, 'A large pothole is causing traffic problems.', 'Closed'),
(1625, 911, 760, 183, 'The public park equipment is damaged.', 'Closed'),
(6268, 316, NULL, 183, 'A large pothole is causing traffic problems.', 'In Progress'),
(7672, 753, 276, 760, 'Street lights are not working at night.', 'Resolved'),
(5486, 711, 483, NULL, 'The road surface is damaged near the school.', 'Closed'),
(2184, 841, 499, 809, 'Water is leaking from an underground pipe.', 'Resolved'),
(4556, 358, 964, 828, 'Several street lights need maintenance.', 'Pending'),
(6255, 797, 483, 760, 'Several street lights need maintenance.', 'Closed'),
(4583, 416, 394, 285, 'Garbage bins have not been emptied.', 'Rejected'),
(9279, 711, 499, 285, 'The road surface is damaged near the school.', 'Pending'),
(7582, 201, 796, 183, 'A blocked drain is causing water accumulation.', 'Resolved'),
(8617, 685, 796, 760, 'The public park equipment is damaged.', 'Rejected'),
(3440, 420, 383, 733, 'The traffic signal is not functioning correctly.', 'Rejected'),
(5439, 797, 483, 285, 'The road surface is damaged near the school.', 'Resolved'),
(3387, 969, 760, 285, 'Water is leaking from an underground pipe.', 'Closed'),
(5140, 223, 324, 733, 'The road surface is damaged near the school.', 'Closed'),
(5404, 507, 964, 733, 'A blocked drain is causing water accumulation.', 'In Progress'),
(8119, 358, 324, 760, 'There is an exposed electrical cable near the sidewalk.', 'Closed'),
(7643, 353, 796, 183, 'There is an exposed electrical cable near the sidewalk.', 'Rejected'),
(7030, 763, 796, 809, 'The road surface is damaged near the school.', 'Resolved'),
(4693, 223, 483, 809, 'The traffic signal is not functioning correctly.', 'In Progress'),
(3366, 490, NULL, 183, 'A large pothole is causing traffic problems.', 'In Progress');



INSERT INTO ComplaintCategories (ComplaintID, CategoryID) VALUES
(2016, 10),
(2016, 23),
(2016, 74),
(2184, 30),
(2184, 32),
(3366, 68),
(3387, 10),
(3387, 23),
(3387, 43),
(3440, 30),
(3440, 43),
(3777, 43),
(4556, 10),
(4556, 23),
(4556, 74),
(4693, 10),
(4693, 43),
(4693, 68),
(4852, 23),
(4852, 90),
(5140, 90),
(5404, 23),
(5404, 43),
(5404, 90),
(5439, 23),
(5439, 32),
(5486, 30),
(5486, 32),
(5522, 10),
(6255, 23),
(6255, 30),
(6255, 43),
(6255, 68),
(6268, 32),
(6413, 23),
(7030, 23),
(7643, 74),
(7643, 90),
(7672, 74),
(8119, 90),
(8617, 23),
(8673, 23),
(8673, 74),
(9279, 43),
(9279, 90);


INSERT INTO Repairs
(RepairID, ComplaintID, WorkerID, RepairDescription, Status)
VALUES
(9448, 6268, 489, 'Damaged equipment has been replaced.', 'In Progress'),
(9185, 3777, 276, 'Inspected the reported issue.', 'Pending'),
(2589, 7030, 574, 'Replacement parts have been ordered.', 'Cancelled'),
(1871, 7316, 964, 'Repair work has been completed.', 'Cancelled'),
(2896, 2184, 489, 'Repair work has been completed.', 'Completed'),
(3604, 5404, 964, 'Repair work has been completed.', 'Cancelled'),
(3721, 4698, 489, 'Damaged equipment has been replaced.', 'Pending'),
(8016, 7316, 483, 'Inspected the reported issue.', 'In Progress'),
(2140, 8673, 499, 'Replacement parts have been ordered.', 'In Progress'),
(7404, 3777, 324, 'Replacement parts have been ordered.', 'In Progress'),
(7352, 4852, 489, 'Damaged equipment has been replaced.', 'Pending'),
(8768, 2184, 489, 'Repair work has been completed.', 'Completed'),
(9769, 6268, 324, 'Replacement parts have been ordered.', 'Pending'),
(5219, 8617, 394, 'Repair work has been completed.', 'Pending'),
(1288, 5404, 276, 'Inspected the reported issue.', 'In Progress'),
(2976, 6255, 394, 'Damaged equipment has been replaced.', 'Completed'),
(9897, 2016, 324, 'Repair work has been completed.', 'Pending'),
(5471, 7030, 796, 'Inspected the reported issue.', 'Completed'),
(6673, 5439, 499, 'Maintenance team scheduled a site visit.', 'Cancelled'),
(2927, 6413, 276, 'Maintenance team scheduled a site visit.', 'Completed'),
(5908, 1625, 276, 'Damaged equipment has been replaced.', 'In Progress'),
(8223, 9279, 324, 'Maintenance team scheduled a site visit.', 'Cancelled');
