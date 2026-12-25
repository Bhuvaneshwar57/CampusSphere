-- ============================================================================
-- CampusSphere - Realistic Seed Data (CSE & ECE Departments)
-- Demo Password for all seeded accounts: Campus@123
-- Note: database/setup.js replaces the placeholder hash with a fresh bcryptjs
-- hash or uses the precomputed $2a$10$ hash below.
-- ============================================================================

USE campussphere;

SET @DEMO_HASH = '$2a$10$/UCEBy7uKUFaIcVX8O0Z1.MReFT88KJl9OhgUGXeXie7Y/VpuIAz.';

-- 1. Roles
INSERT INTO roles (id, name, display_name, description) VALUES
  (1, 'student', 'Student', 'Enrolled student with access to learning, attendance, assignments, exams and quizzes'),
  (2, 'professor', 'Professor', 'Faculty member managing classes, attendance, materials, assignments, marks and quizzes'),
  (3, 'hod', 'Head of Department', 'Department head overseeing students, faculty workload, approvals and reports'),
  (4, 'super_admin', 'Super Admin', 'System administrator managing accounts, departments, academic years and settings')
ON DUPLICATE KEY UPDATE display_name = VALUES(display_name);

-- 2. Departments
INSERT INTO departments (id, code, name, building, established_year, description) VALUES
  (1, 'CSE', 'Computer Science and Engineering', 'Turing Academic Block', 2004, 'Department of Computer Science, AI, Systems and Software Engineering'),
  (2, 'ECE', 'Electronics and Communication Engineering', 'Maxwell Innovation Block', 2004, 'Department of VLSI, Embedded Systems, Signal Processing and Communications')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- 3. Academic Years & Semesters
INSERT INTO academic_years (id, label, start_date, end_date, is_current) VALUES
  (1, '2025-2026', '2025-08-01', '2026-06-30', 0),
  (2, '2026-2027', '2026-08-01', '2027-06-30', 1)
ON DUPLICATE KEY UPDATE is_current = VALUES(is_current);

INSERT INTO semesters (id, academic_year_id, number, name, start_date, end_date, is_active) VALUES
  (1, 1, 4, 'Semester 4 (2025-26)', '2026-01-15', '2026-06-15', 0),
  (2, 2, 3, 'Semester 3 (2026-27)', '2026-08-10', '2026-12-30', 1),
  (3, 2, 5, 'Semester 5 (2026-27)', '2026-08-10', '2026-12-30', 1),
  (4, 2, 7, 'Semester 7 (2026-27)', '2026-08-10', '2026-12-30', 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- 4. Sections
INSERT INTO sections (id, department_id, semester_id, name, room_number, capacity) VALUES
  (1, 1, 3, 'A', 'TB-301', 60),
  (2, 1, 3, 'B', 'TB-302', 60),
  (3, 2, 3, 'A', 'MB-201', 60),
  (4, 1, 2, 'A', 'TB-201', 60)
ON DUPLICATE KEY UPDATE room_number = VALUES(room_number);

-- 5. Users
INSERT INTO users (id, role_id, username, email, password_hash, full_name, phone, is_active) VALUES
  -- Super Admin
  (1, 4, 'admin', 'admin@campussphere.edu', @DEMO_HASH, 'prof. Bhuvan ', '+91 8147047242', 1),
  -- HODs
  (2, 3, 'HODCSE01', 'hod.cse@campussphere.edu', @DEMO_HASH, 'Dr. Rajeshwari Rao', '+91 98450 20001', 1),
  (3, 3, 'HODECE01', 'hod.ece@campussphere.edu', @DEMO_HASH, 'Dr. Vikram Kulkarni', '+91 98450 20002', 1),
  -- Professors
  (4, 2, 'FACCS101', 'ananya.sharma@campussphere.edu', @DEMO_HASH, 'Prof. Ananya Sharma', '+91 98450 30001', 1),
  (5, 2, 'FACCS102', 'karthik.nair@campussphere.edu', @DEMO_HASH, 'Prof. Karthik Nair', '+91 98450 30002', 1),
  (6, 2, 'FACEC201', 'meera.iyer@campussphere.edu', @DEMO_HASH, 'Prof. Meera Iyer', '+91 98450 30003', 1),
  -- Students
  (7, 1, '1CS24CS001', 'aarav.patel@campussphere.edu', @DEMO_HASH, 'Aarav Patel', '+91 98450 40001', 1),
  (8, 1, '1CS24CS002', 'diya.menon@campussphere.edu', @DEMO_HASH, 'Diya Menon', '+91 98450 40002', 1),
  (9, 1, '1CS24CS003', 'rohan.deshmukh@campussphere.edu', @DEMO_HASH, 'Rohan Deshmukh', '+91 98450 40003', 1),
  (10, 1, '1CS24CS004', 'sneha.reddy@campussphere.edu', @DEMO_HASH, 'Sneha Reddy', '+91 98450 40004', 1),
  (11, 1, '1CS24EC001', 'aditya.verma@campussphere.edu', @DEMO_HASH, 'Aditya Verma', '+91 98450 40005', 1),
  (12, 1, '1CS24EC002', 'kavya.krishnan@campussphere.edu', @DEMO_HASH, 'Kavya Krishnan', '+91 98450 40006', 1)
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

-- 6. HOD Profiles
INSERT INTO hods (id, user_id, faculty_id, department_id, qualification, appointed_date, office_room) VALUES
  (1, 2, 'HODCSE01', 1, 'Ph.D. in Distributed Systems', '2022-07-01', 'TB-101'),
  (2, 3, 'HODECE01', 2, 'Ph.D. in VLSI Architecture', '2023-01-15', 'MB-101')
ON DUPLICATE KEY UPDATE office_room = VALUES(office_room);

-- 7. Professor Profiles
INSERT INTO professors (id, user_id, faculty_id, department_id, designation, qualification, specialization, joining_date, cabin_number) VALUES
  (1, 4, 'FACCS101', 1, 'Associate Professor', 'M.Tech, Ph.D. (CSE)', 'Algorithms & Database Systems', '2019-08-01', 'TB-214'),
  (2, 5, 'FACCS102', 1, 'Assistant Professor', 'M.Tech (CSE)', 'Operating Systems & Computer Networks', '2021-01-10', 'TB-218'),
  (3, 6, 'FACEC201', 2, 'Associate Professor', 'M.Tech, Ph.D. (ECE)', 'Digital Signal Processing & Embedded VLSI', '2018-07-15', 'MB-210')
ON DUPLICATE KEY UPDATE designation = VALUES(designation);

-- 8. Student Profiles
INSERT INTO students (id, user_id, usn, admission_number, department_id, current_semester_id, section_id, batch_year, dob, gender, blood_group, guardian_name, guardian_phone, address) VALUES
  (1, 7, '1CS24CS001', 'ADM-2024-001', 1, 3, 1, 2024, '2006-04-12', 'Male', 'O+', 'Suresh Patel', '+91 98450 90001', '42 Indiranagar, Bengaluru 560038'),
  (2, 8, '1CS24CS002', 'ADM-2024-002', 1, 3, 1, 2024, '2006-07-21', 'Female', 'A+', 'Ramesh Menon', '+91 98450 90002', '18 Koramangala 4th Block, Bengaluru 560034'),
  (3, 9, '1CS24CS003', 'ADM-2024-003', 1, 3, 1, 2024, '2006-02-08', 'Male', 'B+', 'Prakash Deshmukh', '+91 98450 90003', '9 Jayanagar 3rd Block, Bengaluru 560011'),
  (4, 10, '1CS24CS004', 'ADM-2024-004', 1, 3, 2, 2024, '2006-09-14', 'Female', 'AB+', 'Venkat Reddy', '+91 98450 90004', '77 Whitefield Main Rd, Bengaluru 560066'),
  (5, 11, '1CS24EC001', 'ADM-2024-101', 2, 3, 3, 2024, '2006-05-19', 'Male', 'O-', 'Mahesh Verma', '+91 98450 90005', '15 Malleshwaram 8th Cross, Bengaluru 560003'),
  (6, 12, '1CS24EC002', 'ADM-2024-102', 2, 3, 3, 2024, '2006-11-03', 'Female', 'B-', 'Srinivas Krishnan', '+91 98450 90006', '30 HSR Layout Sector 2, Bengaluru 560102')
ON DUPLICATE KEY UPDATE usn = VALUES(usn);

-- 9. Subjects (Sem 5 CSE & ECE + Sem 4 CSE historical)
INSERT INTO subjects (id, code, name, department_id, semester_id, credits, subject_type, syllabus_summary) VALUES
  (1, 'CS501', 'Database Management Systems', 1, 3, 4.0, 'theory', 'Relational model, SQL, normalization (1NF-BCNF), indexing, transactions, ACID and concurrency control.'),
  (2, 'CS502', 'Operating Systems', 1, 3, 4.0, 'theory', 'Process scheduling, deadlocks, memory management, virtual memory, file systems and Linux internals.'),
  (3, 'CS503', 'Computer Networks', 1, 3, 3.0, 'theory', 'OSI & TCP/IP stack, routing algorithms, congestion control, DNS, HTTP and network security.'),
  (4, 'CS504', 'Design and Analysis of Algorithms', 1, 3, 4.0, 'theory', 'Asymptotic complexity, divide and conquer, dynamic programming, greedy, graph algorithms and NP-completeness.'),
  (5, 'CS505L', 'DBMS & Systems Lab', 1, 3, 2.0, 'lab', 'Hands-on SQL stored procedures, triggers, OS scheduling simulations and socket programming.'),
  (6, 'EC501', 'Digital Signal Processing', 2, 3, 4.0, 'theory', 'DFT, FFT, FIR/IIR filter design, multirate signal processing and DSP architectures.'),
  (7, 'EC502', 'VLSI Design', 2, 3, 4.0, 'theory', 'CMOS inverter characteristics, stick diagrams, static/dynamic logic, Verilog HDL and timing analysis.'),
  (8, 'CS401', 'Data Structures', 1, 1, 4.0, 'theory', 'Arrays, linked lists, trees, AVL, heaps, graphs and hashing.'),
  (9, 'CS402', 'Computer Organization', 1, 1, 4.0, 'theory', 'Instruction set architecture, pipelining, cache hierarchy and I/O organization.'),
  (10, 'CS403', 'Software Engineering', 1, 1, 3.0, 'theory', 'SDLC, Agile, UML, requirements modeling, software testing and DevOps basics.')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- 10. Student Enrollments (Sem 5 CSE Sec A & B, ECE Sec A)
INSERT IGNORE INTO student_enrollments (student_id, subject_id, semester_id, section_id, academic_year_id) VALUES
  -- Aarav, Diya, Rohan in CSE Sem 5 Sec A
  (1, 1, 3, 1, 2), (1, 2, 3, 1, 2), (1, 3, 3, 1, 2), (1, 4, 3, 1, 2), (1, 5, 3, 1, 2),
  (2, 1, 3, 1, 2), (2, 2, 3, 1, 2), (2, 3, 3, 1, 2), (2, 4, 3, 1, 2), (2, 5, 3, 1, 2),
  (3, 1, 3, 1, 2), (3, 2, 3, 1, 2), (3, 3, 3, 1, 2), (3, 4, 3, 1, 2), (3, 5, 3, 1, 2),
  -- Sneha in CSE Sem 5 Sec B
  (4, 1, 3, 2, 2), (4, 2, 3, 2, 2), (4, 3, 3, 2, 2), (4, 4, 3, 2, 2),
  -- Aditya, Kavya in ECE Sem 5 Sec A
  (5, 6, 3, 3, 2), (5, 7, 3, 3, 2),
  (6, 6, 3, 3, 2), (6, 7, 3, 3, 2);

-- 11. Professor Subject Assignments
INSERT IGNORE INTO professor_subjects (professor_id, subject_id, semester_id, section_id, academic_year_id, weekly_hours) VALUES
  (1, 1, 3, 1, 2, 4), -- Ananya: DBMS Sec A
  (1, 4, 3, 1, 2, 4), -- Ananya: DAA Sec A
  (1, 1, 3, 2, 2, 4), -- Ananya: DBMS Sec B
  (2, 2, 3, 1, 2, 4), -- Karthik: OS Sec A
  (2, 3, 3, 1, 2, 3), -- Karthik: CN Sec A
  (2, 5, 3, 1, 2, 3), -- Karthik: DBMS & Sys Lab Sec A
  (3, 6, 3, 3, 2, 4), -- Meera: DSP ECE Sec A
  (3, 7, 3, 3, 2, 4); -- Meera: VLSI ECE Sec A

-- 12. Timetables (Weekly Schedule for CSE Sem 5 Sec A & ECE Sem 5 Sec A)
INSERT INTO timetables (id, department_id, semester_id, section_id, subject_id, professor_id, day_of_week, start_time, end_time, room_number, session_type) VALUES
  (1, 1, 3, 1, 1, 1, 'Monday',    '09:00:00', '10:00:00', 'TB-301', 'lecture'),
  (2, 1, 3, 1, 2, 2, 'Monday',    '10:00:00', '11:00:00', 'TB-301', 'lecture'),
  (3, 1, 3, 1, 4, 1, 'Monday',    '11:15:00', '12:15:00', 'TB-301', 'lecture'),
  (4, 1, 3, 1, 5, 2, 'Monday',    '14:00:00', '16:00:00', 'CS-Lab-2', 'lab'),
  (5, 1, 3, 1, 3, 2, 'Tuesday',   '09:00:00', '10:00:00', 'TB-301', 'lecture'),
  (6, 1, 3, 1, 1, 1, 'Tuesday',   '10:00:00', '11:00:00', 'TB-301', 'lecture'),
  (7, 1, 3, 1, 4, 1, 'Wednesday', '09:00:00', '10:00:00', 'TB-301', 'lecture'),
  (8, 1, 3, 1, 2, 2, 'Wednesday', '11:15:00', '12:15:00', 'TB-301', 'lecture'),
  (9, 1, 3, 1, 3, 2, 'Thursday',  '09:00:00', '10:00:00', 'TB-301', 'lecture'),
  (10,1, 3, 1, 1, 1, 'Thursday',  '10:00:00', '11:00:00', 'TB-301', 'tutorial'),
  (11,1, 3, 1, 2, 2, 'Friday',    '09:00:00', '10:00:00', 'TB-301', 'lecture'),
  (12,1, 3, 1, 4, 1, 'Friday',    '10:00:00', '11:00:00', 'TB-301', 'lecture'),
  (13,1, 3, 1, 3, 2, 'Saturday',  '09:30:00', '10:30:00', 'TB-301', 'lecture'),
  (14,2, 3, 3, 6, 3, 'Monday',    '09:00:00', '10:00:00', 'MB-201', 'lecture'),
  (15,2, 3, 3, 7, 3, 'Tuesday',   '10:00:00', '11:00:00', 'MB-201', 'lecture')
ON DUPLICATE KEY UPDATE room_number = VALUES(room_number);

-- 13. Attendance Records (Aarav: >80% in DBMS/OS/DAA/Lab, 66.7% in CN to demonstrate low-attendance warning; Rohan: <70% overall)
INSERT IGNORE INTO attendance (student_id, subject_id, section_id, professor_id, attendance_date, period_number, status, remarks) VALUES
  -- CS501 DBMS (8 sessions)
  (1, 1, 1, 1, '2026-11-16', 1, 'present', NULL), (1, 1, 1, 1, '2026-11-17', 2, 'present', NULL),
  (1, 1, 1, 1, '2026-11-19', 2, 'present', NULL), (1, 1, 1, 1, '2026-11-23', 1, 'absent', NULL),
  (1, 1, 1, 1, '2026-11-24', 2, 'present', NULL), (1, 1, 1, 1, '2026-11-26', 2, 'present', NULL),
  (1, 1, 1, 1, '2026-11-30', 1, 'on_duty', 'Hackathon participation'), (1, 1, 1, 1, '2026-12-01', 2, 'present', NULL),
  (2, 1, 1, 1, '2026-11-16', 1, 'present', NULL), (2, 1, 1, 1, '2026-11-17', 2, 'present', NULL),
  (2, 1, 1, 1, '2026-11-19', 2, 'present', NULL), (2, 1, 1, 1, '2026-11-23', 1, 'present', NULL),
  (2, 1, 1, 1, '2026-11-24', 2, 'present', NULL), (2, 1, 1, 1, '2026-11-26', 2, 'present', NULL),
  (2, 1, 1, 1, '2026-11-30', 1, 'present', NULL), (2, 1, 1, 1, '2026-12-01', 2, 'present', NULL),
  (3, 1, 1, 1, '2026-11-16', 1, 'absent', NULL),  (3, 1, 1, 1, '2026-11-17', 2, 'present', NULL),
  (3, 1, 1, 1, '2026-11-19', 2, 'absent', NULL),  (3, 1, 1, 1, '2026-11-23', 1, 'absent', NULL),
  (3, 1, 1, 1, '2026-11-24', 2, 'present', NULL), (3, 1, 1, 1, '2026-11-26', 2, 'present', NULL),
  (3, 1, 1, 1, '2026-11-30', 1, 'absent', NULL),  (3, 1, 1, 1, '2026-12-01', 2, 'present', NULL),
  -- CS502 OS (6 sessions)
  (1, 2, 1, 2, '2026-11-16', 2, 'present', NULL), (1, 2, 1, 2, '2026-11-18', 3, 'present', NULL),
  (1, 2, 1, 2, '2026-11-20', 1, 'present', NULL), (1, 2, 1, 2, '2026-11-25', 3, 'present', NULL),
  (1, 2, 1, 2, '2026-11-27', 1, 'absent', NULL),  (1, 2, 1, 2, '2026-12-02', 3, 'present', NULL),
  (2, 2, 1, 2, '2026-11-16', 2, 'present', NULL), (2, 2, 1, 2, '2026-11-18', 3, 'present', NULL),
  (2, 2, 1, 2, '2026-11-20', 1, 'present', NULL), (2, 2, 1, 2, '2026-11-25', 3, 'absent', NULL),
  (2, 2, 1, 2, '2026-11-27', 1, 'present', NULL), (2, 2, 1, 2, '2026-12-02', 3, 'present', NULL),
  (3, 2, 1, 2, '2026-11-16', 2, 'absent', NULL),  (3, 2, 1, 2, '2026-11-18', 3, 'present', NULL),
  (3, 2, 1, 2, '2026-11-20', 1, 'absent', NULL),  (3, 2, 1, 2, '2026-11-25', 3, 'present', NULL),
  (3, 2, 1, 2, '2026-11-27', 1, 'absent', NULL),  (3, 2, 1, 2, '2026-12-02', 3, 'present', NULL),
  -- CS503 CN (6 sessions -> Aarav 4/6 = 66.7% warning)
  (1, 3, 1, 2, '2026-11-17', 1, 'present', NULL), (1, 3, 1, 2, '2026-11-19', 1, 'absent', NULL),
  (1, 3, 1, 2, '2026-11-21', 1, 'present', NULL), (1, 3, 1, 2, '2026-11-24', 1, 'absent', NULL),
  (1, 3, 1, 2, '2026-11-26', 1, 'present', NULL), (1, 3, 1, 2, '2026-12-03', 1, 'present', NULL),
  (2, 3, 1, 2, '2026-11-17', 1, 'present', NULL), (2, 3, 1, 2, '2026-11-19', 1, 'present', NULL),
  (2, 3, 1, 2, '2026-11-21', 1, 'present', NULL), (2, 3, 1, 2, '2026-11-24', 1, 'present', NULL),
  (2, 3, 1, 2, '2026-11-26', 1, 'present', NULL), (2, 3, 1, 2, '2026-12-03', 1, 'present', NULL),
  (3, 3, 1, 2, '2026-11-17', 1, 'absent', NULL),  (3, 3, 1, 2, '2026-11-19', 1, 'absent', NULL),
  (3, 3, 1, 2, '2026-11-21', 1, 'present', NULL), (3, 3, 1, 2, '2026-11-24', 1, 'present', NULL),
  (3, 3, 1, 2, '2026-11-26', 1, 'absent', NULL),  (3, 3, 1, 2, '2026-12-03', 1, 'absent', NULL),
  -- CS504 DAA (5 sessions)
  (1, 4, 1, 1, '2026-11-16', 3, 'present', NULL), (1, 4, 1, 1, '2026-11-18', 1, 'present', NULL),
  (1, 4, 1, 1, '2026-11-23', 3, 'present', NULL), (1, 4, 1, 1, '2026-11-25', 1, 'present', NULL),
  (1, 4, 1, 1, '2026-12-04', 2, 'present', NULL),
  -- CS505L Lab (4 sessions)
  (1, 5, 1, 2, '2026-11-16', 5, 'present', NULL), (1, 5, 1, 2, '2026-11-23', 5, 'present', NULL),
  (1, 5, 1, 2, '2026-11-30', 5, 'present', NULL), (1, 5, 1, 2, '2026-12-07', 5, 'present', NULL),
  -- ECE DSP
  (5, 6, 3, 3, '2026-11-16', 1, 'present', NULL), (5, 6, 3, 3, '2026-11-23', 1, 'present', NULL),
  (6, 6, 3, 3, '2026-11-16', 1, 'present', NULL), (6, 6, 3, 3, '2026-11-23', 1, 'absent', NULL);

-- 14. Study Materials
INSERT INTO study_materials (id, subject_id, professor_id, section_id, module_number, module_title, title, description, material_type, external_url, is_published) VALUES
  (1, 1, 1, 1, 1, 'Relational Model & SQL', 'Module 1: ER Modeling to Relational Algebra Notes', 'Complete lecture summary covering ER diagrams, cardinality constraints, and relational algebra operators.', 'notes', NULL, 1),
  (2, 1, 1, 1, 2, 'Normalization & Indexing', 'BCNF & B+ Tree Indexing Slide Deck', 'Visual breakdown of 1NF through BCNF decomposition and B+ tree insertion/deletion.', 'ppt', 'https://ocw.mit.edu/courses/6-830-database-systems-fall-2010/', 1),
  (3, 1, 1, NULL, 0, 'Course Syllabus & PYQs', 'CS501 Official Syllabus & 2024-25 Question Bank', 'University syllabus and previous year semester question papers for practice.', 'pyq', NULL, 1),
  (4, 2, 2, 1, 1, 'Process Management & Scheduling', 'CPU Scheduling & Deadlock Prevention Video Lecture', 'Recorded walkthrough of FCFS, SJF, Round Robin, and Banker Algorithm.', 'video', 'https://www.youtube.com/watch?v=26QPDBe-NB8', 1),
  (5, 3, 2, 1, 2, 'Transport & Network Layer', 'TCP Congestion Control & Routing Protocols Guide', 'Detailed study notes on Dijkstra link-state routing, Bellman-Ford, and TCP Reno.', 'pdf', NULL, 1),
  (6, 4, 1, 1, 3, 'Dynamic Programming', 'Dynamic Programming Patterns & Memoization Handout', 'LCS, Knapsack, Matrix Chain Multiplication with recurrence derivations.', 'notes', NULL, 1),
  (7, 6, 3, 3, 1, 'Discrete Fourier Transform', 'FFT Radix-2 Butterfly Architecture Notes', 'Derivation and butterfly signal flow graphs for 8-point DFT.', 'notes', NULL, 1)
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT IGNORE INTO study_material_bookmarks (student_id, material_id) VALUES (1, 1), (1, 6);

-- 15. Assignments & Submissions
INSERT INTO assignments (id, subject_id, section_id, professor_id, title, instructions, max_marks, due_date, allow_resubmission) VALUES
  (1, 1, 1, 1, 'Normalization & Schema Design Project', 'Design a 3NF/BCNF schema for a Hospital Management System, draw the ER diagram, and include 10 analytical SQL queries.', 20.00, '2026-12-18 23:59:00', 1),
  (2, 2, 1, 2, 'CPU Scheduler Simulator in C/Python', 'Implement FCFS, SJF, and Round Robin scheduling algorithms and compare average waiting & turnaround times.', 20.00, '2026-12-15 23:59:00', 1),
  (3, 4, 1, 1, 'Dynamic Programming Problem Set', 'Solve the 5 attached DP optimization problems with time & space complexity proofs.', 20.00, '2026-12-01 23:59:00', 0),
  (4, 3, 1, 2, 'Wireshark Packet Capture Lab Report', 'Capture HTTP, DNS, and TCP 3-way handshake packets and document header fields.', 15.00, '2026-12-22 23:59:00', 1),
  (5, 6, 3, 3, 'FIR Filter Design using Windowing', 'Design a low-pass FIR filter using Hamming window in MATLAB/Python and plot magnitude response.', 20.00, '2026-12-20 23:59:00', 1)
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO assignment_submissions (id, assignment_id, student_id, file_url, file_name, student_notes, marks_obtained, feedback, status, evaluated_by, evaluated_at) VALUES
  (1, 3, 1, '/uploads/submissions/sample_dp_aarav.pdf', 'aarav_dp_solutions.pdf', 'Completed all 5 problems with recurrence tables.', 18.50, 'Excellent recurrence proofs and clean complexity analysis.', 'evaluated', 1, '2026-12-03 16:30:00'),
  (2, 3, 2, '/uploads/submissions/sample_dp_diya.pdf', 'diya_dp_solutions.pdf', 'Attached PDF with Python verification.', 19.00, 'Outstanding work.', 'evaluated', 1, '2026-12-03 16:40:00'),
  (3, 1, 2, '/uploads/submissions/sample_dbms_diya.pdf', 'diya_hospital_erd.pdf', 'Includes BCNF proof and SQL scripts.', NULL, NULL, 'submitted', NULL, NULL)
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- 16. Internal Marks (Sem 5)
INSERT INTO internal_marks (student_id, subject_id, semester_id, professor_id, ia1_marks, ia2_marks, ia3_marks, assignment_marks, lab_marks, total_internal, max_internal) VALUES
  -- Aarav (CS501..CS505L)
  (1, 1, 3, 1, 22.0, 24.0, 23.0, 18.0, 0.0, 44.0, 50.0),
  (1, 2, 3, 2, 20.0, 21.5, 22.0, 17.0, 0.0, 41.0, 50.0),
  (1, 3, 3, 2, 18.0, 19.0, 20.0, 16.0, 0.0, 37.5, 50.0),
  (1, 4, 3, 1, 24.0, 23.5, 24.5, 19.0, 0.0, 46.5, 50.0),
  (1, 5, 3, 2, 23.0, 24.0, 0.0,  18.0, 23.0, 46.0, 50.0),
  -- Diya
  (2, 1, 3, 1, 24.0, 24.5, 24.0, 19.0, 0.0, 47.0, 50.0),
  (2, 2, 3, 2, 22.0, 23.0, 23.5, 18.0, 0.0, 44.5, 50.0),
  (2, 3, 3, 2, 21.0, 22.0, 22.5, 18.0, 0.0, 43.0, 50.0),
  (2, 4, 3, 1, 23.0, 24.0, 24.0, 19.0, 0.0, 46.0, 50.0),
  -- Rohan (needs academic support)
  (3, 1, 3, 1, 12.0, 14.0, 13.0, 10.0, 0.0, 25.0, 50.0),
  (3, 2, 3, 2, 11.0, 12.5, 13.5, 9.0,  0.0, 23.5, 50.0),
  (3, 3, 3, 2, 10.0, 11.0, 12.0, 8.0,  0.0, 21.0, 50.0),
  -- ECE
  (5, 6, 3, 3, 21.0, 22.0, 23.0, 17.5, 0.0, 42.5, 50.0),
  (6, 6, 3, 3, 23.0, 24.0, 24.0, 19.0, 0.0, 46.0, 50.0)
ON DUPLICATE KEY UPDATE total_internal = VALUES(total_internal);

-- 17. Examinations & Historical Sem 4 Results (for SGPA/CGPA)
INSERT INTO examinations (id, academic_year_id, semester_id, department_id, name, exam_type, start_date, end_date, status) VALUES
  (1, 1, 1, 1, 'End Semester Examination - Sem 4 (May 2026)', 'semester', '2026-05-18', '2026-05-30', 'published'),
  (2, 2, 3, 1, 'End Semester Examination - Sem 5 (Dec 2026)', 'semester', '2026-12-26', '2027-01-08', 'upcoming'),
  (3, 2, 3, 2, 'ECE End Semester Examination - Sem 5 (Dec 2026)', 'semester', '2026-12-26', '2027-01-08', 'upcoming')
ON DUPLICATE KEY UPDATE status = VALUES(status);

INSERT INTO examination_results (examination_id, student_id, subject_id, internal_marks, external_marks, total_marks, max_marks, grade, grade_points, credits_earned, result_status) VALUES
  -- Aarav Sem 4
  (1, 1, 8,  45.0, 43.0, 88.0, 100.0, 'A+', 9.00, 4.0, 'pass'),
  (1, 1, 9,  42.0, 40.0, 82.0, 100.0, 'A',  8.00, 4.0, 'pass'),
  (1, 1, 10, 46.0, 46.0, 92.0, 100.0, 'O', 10.00, 3.0, 'pass'),
  -- Diya Sem 4
  (1, 2, 8,  48.0, 46.0, 94.0, 100.0, 'O', 10.00, 4.0, 'pass'),
  (1, 2, 9,  45.0, 44.0, 89.0, 100.0, 'A+', 9.00, 4.0, 'pass'),
  (1, 2, 10, 47.0, 45.0, 92.0, 100.0, 'O', 10.00, 3.0, 'pass'),
  -- Rohan Sem 4
  (1, 3, 8,  28.0, 29.0, 57.0, 100.0, 'C',  6.00, 4.0, 'pass'),
  (1, 3, 9,  24.0, 18.0, 42.0, 100.0, 'F',  0.00, 0.0, 'fail'),
  (1, 3, 10, 32.0, 31.0, 63.0, 100.0, 'B',  7.00, 3.0, 'pass')
ON DUPLICATE KEY UPDATE total_marks = VALUES(total_marks);

-- 18. Online Quizzes
INSERT INTO quizzes (id, subject_id, section_id, professor_id, title, description, time_limit_minutes, total_marks, start_time, end_time, is_published) VALUES
  (1, 1, 1, 1, 'DBMS Normalization & Indexing Check', 'Timed 5-question MCQ quiz on BCNF, 3NF and B+ Trees.', 10, 5.00, '2026-12-01 00:00:00', '2026-12-30 23:59:00', 1),
  (2, 2, 1, 2, 'OS Process Scheduling & Deadlocks Quiz', 'Quick concept assessment on Semaphores, Banker Algorithm and Paging.', 10, 5.00, '2026-12-01 00:00:00', '2026-12-30 23:59:00', 1)
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO quiz_questions (id, quiz_id, question_text, marks, question_order) VALUES
  (1, 1, 'Which normal form eliminates all transitive dependencies of non-prime attributes on candidate keys?', 1.00, 1),
  (2, 1, 'In a B+ tree, where are all actual data record pointers stored?', 1.00, 2),
  (3, 1, 'Which ACID property guarantees that a committed transaction persists even after a power failure?', 1.00, 3),
  (4, 1, 'Which SQL command is used to remove a table structure completely from the database?', 1.00, 4),
  (5, 1, 'Two-phase locking (2PL) guarantees which of the following?', 1.00, 5),
  (6, 2, 'Which scheduling algorithm can cause starvation of long processes?', 1.00, 1),
  (7, 2, 'Which condition is NOT one of Coffman four deadlock conditions?', 1.00, 2),
  (8, 2, 'What hardware component caches recent virtual-to-physical page translations?', 1.00, 3),
  (9, 2, 'Belady anomaly is observed in which page replacement algorithm?', 1.00, 4),
  (10, 2, 'A counting semaphore initialized to 1 behaves similarly to a:', 1.00, 5)
ON DUPLICATE KEY UPDATE question_text = VALUES(question_text);

INSERT INTO quiz_options (id, question_id, option_text, is_correct) VALUES
  (1, 1, '1NF', 0), (2, 1, '2NF', 0), (3, 1, '3NF', 1), (4, 1, '4NF', 0),
  (5, 2, 'Root node only', 0), (6, 2, 'Leaf nodes only', 1), (7, 2, 'Internal nodes only', 0), (8, 2, 'Header block', 0),
  (9, 3, 'Atomicity', 0), (10, 3, 'Consistency', 0), (11, 3, 'Isolation', 0), (12, 3, 'Durability', 1),
  (13, 4, 'DELETE', 0), (14, 4, 'TRUNCATE', 0), (15, 4, 'DROP TABLE', 1), (16, 4, 'REMOVE', 0),
  (17, 5, 'Conflict serializability', 1), (18, 5, 'Deadlock freedom', 0), (19, 5, 'Starvation freedom', 0), (20, 5, 'Viewless recovery', 0),
  (21, 6, 'Round Robin', 0), (22, 6, 'FCFS', 0), (23, 6, 'Shortest Job First (SJF)', 1), (24, 6, 'Lottery Scheduling', 0),
  (25, 7, 'Mutual Exclusion', 0), (26, 7, 'Preemption Allowed', 1), (27, 7, 'Hold and Wait', 0), (28, 7, 'Circular Wait', 0),
  (29, 8, 'ALU', 0), (30, 8, 'TLB (Translation Lookaside Buffer)', 1), (31, 8, 'DMA Controller', 0), (32, 8, 'Instruction Register', 0),
  (33, 9, 'LRU', 0), (34, 9, 'Optimal', 0), (35, 9, 'FIFO', 1), (36, 9, 'Clock', 0),
  (37, 10, 'Binary Semaphore / Mutex', 1), (38, 10, 'Spin Barrier', 0), (39, 10, 'Deadlock Detector', 0), (40, 10, 'Page Table', 0)
ON DUPLICATE KEY UPDATE option_text = VALUES(option_text);

-- Completed sample quiz attempt for Diya on Quiz 1 (Aarav still has Quiz 1 & 2 available to attempt)
INSERT INTO quiz_attempts (id, quiz_id, student_id, started_at, submitted_at, score, max_score, status) VALUES
  (1, 1, 2, '2026-12-05 10:00:00', '2026-12-05 10:06:30', 5.00, 5.00, 'completed')
ON DUPLICATE KEY UPDATE score = VALUES(score);

-- 19. Announcements
INSERT INTO announcements (id, author_user_id, department_id, semester_id, section_id, target_role, title, content, priority, is_pinned) VALUES
  (1, 2, 1, NULL, NULL, 'all', 'Semester 5 Final Practical & Exam Schedule Released', 'All CSE Semester 5 students are informed that End Semester Examinations begin December 26, 2026. Ensure minimum 75% attendance before hall ticket generation.', 'urgent', 1),
  (2, 4, 1, 3, 1, 'student', 'DBMS Project Viva & ER Diagram Review', 'Bring your printed ER schemas and SQL query logs to TB-301 during Thursday tutorial hour.', 'important', 0),
  (3, 1, NULL, NULL, NULL, 'all', 'CampusSphere Winter Hackathon 2026 Registrations Open', 'Teams of 2-4 from CSE and ECE can register by December 18 for the 24-hour Smart Campus Innovation Challenge.', 'normal', 1),
  (4, 2, 1, NULL, NULL, 'professor', 'Faculty Marks Submission Deadline: Dec 20', 'All CSE professors are requested to finalize IA3 and assignment internal marks before Dec 20 for HOD verification.', 'important', 0)
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- 20. Notifications
INSERT INTO notifications (user_id, category, title, message, link, is_read) VALUES
  (7, 'attendance', 'Low Attendance Alert: Computer Networks', 'Your attendance in CS503 (Computer Networks) is 66.7%, below the 75% requirement.', '/student/attendance', 0),
  (7, 'assignment', 'Assignment Due Soon: OS Scheduler Simulator', 'CS502 assignment is due on Dec 15, 2026. Upload your solution before the deadline.', '/student/assignments', 0),
  (7, 'quiz', 'New Quiz Available: DBMS Normalization & Indexing', 'Prof. Ananya Sharma published a 10-minute quiz for CS501.', '/student/quizzes', 0),
  (7, 'exam', 'Upcoming Semester Examination', 'End Semester Examination - Sem 5 starts on Dec 26, 2026.', '/student/timetable', 1),
  (4, 'assignment', 'New Assignment Submission', 'Diya Menon submitted Normalization & Schema Design Project.', '/professor/evaluations', 0),
  (2, 'approval', '3 Pending Approval Requests', 'Faculty have submitted attendance, timetable and marks correction requests for CSE.', '/hod/approvals', 0);

-- 21. Messages & Academic Doubts
INSERT INTO messages (sender_id, receiver_id, subject_id, thread_type, subject_line, body, is_read) VALUES
  (7, 4, 1, 'doubt', 'Clarification on BCNF vs 3NF Lossless Join', 'Maam, in Module 2 example 4, why does decomposing R(A,B,C) preserve lossless join even when dependency preservation fails?', 1),
  (4, 7, 1, 'doubt', 'Re: Clarification on BCNF vs 3NF Lossless Join', 'Great question Aarav! Lossless join is guaranteed because the intersection (B) is a superkey of one of the decomposed relations, whereas dependency preservation requires checking F+ projection.', 0),
  (7, 5, 2, 'doubt', 'Round Robin Time Quantum Selection', 'Sir, for the OS simulator assignment, what range of time quantum values should we benchmark?', 0);

-- 22. Events, Placements & Internships
INSERT INTO events (id, department_id, created_by, title, category, description, event_date, location, organizer, registration_link) VALUES
  (1, NULL, 1, 'CampusSphere TechFest & Hackathon 2026', 'event', 'Annual inter-departmental hackathon, paper presentation and robotics showcase.', '2026-12-20 09:30:00', 'Main Auditorium & Turing Block', 'Student Technical Council', 'https://campussphere.edu/techfest'),
  (2, 1, 2, 'Cloud & AI Software Intern Drive - Apex Systems', 'internship', '6-month paid summer internship for pre-final year CSE/ECE students with CGPA >= 7.5.', '2026-12-19 10:00:00', 'Placement Seminar Hall', 'Training & Placement Cell', 'https://campussphere.edu/placements/apex'),
  (3, NULL, 1, 'Full-Stack & Embedded Placement Prep Bootcamp', 'placement', 'Mock technical interviews, DSA drills and system design sessions with alumni engineers.', '2026-12-16 14:00:00', 'Seminar Hall B', 'Career Guidance Cell', NULL),
  (4, 1, 2, 'End Semester Theory Examination Schedule', 'exam_schedule', 'CS501 (Dec 26), CS502 (Dec 29), CS503 (Jan 2), CS504 (Jan 5) - 09:30 AM to 12:30 PM.', '2026-12-26 09:30:00', 'Exam Block Halls 1-6', 'Controller of Examinations', NULL)
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- 23. Library Books & Issues
INSERT INTO library_books (id, isbn, title, author, category, department_id, total_copies, available_copies, shelf_location) VALUES
  (1, '978-0078022159', 'Database System Concepts (7th Ed.)', 'Silberschatz, Korth, Sudarshan', 'Database Systems', 1, 10, 8, 'CSE-R2-S4'),
  (2, '978-1119800361', 'Operating System Concepts (10th Ed.)', 'Silberschatz, Galvin, Gagne', 'Operating Systems', 1, 12, 10, 'CSE-R1-S2'),
  (3, '978-0262046305', 'Introduction to Algorithms (4th Ed.)', 'Cormen, Leiserson, Rivest, Stein', 'Algorithms', 1, 8, 6, 'CSE-R3-S1'),
  (4, '978-0133594140', 'Computer Networking: A Top-Down Approach', 'Kurose & Ross', 'Networking', 1, 9, 9, 'CSE-R2-S6'),
  (5, '978-0131988422', 'Discrete-Time Signal Processing', 'Oppenheim & Schafer', 'Signal Processing', 2, 6, 5, 'ECE-R1-S3')
ON DUPLICATE KEY UPDATE available_copies = VALUES(available_copies);

INSERT INTO library_issues (id, book_id, student_id, issued_date, due_date, returned_date, fine_amount, status) VALUES
  (1, 1, 1, '2026-11-28', '2026-12-12', NULL, 0.00, 'issued'),
  (2, 3, 1, '2026-11-10', '2026-11-24', '2026-11-23', 0.00, 'returned'),
  (3, 2, 3, '2026-11-15', '2026-11-29', NULL, 40.00, 'overdue')
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- 24. Feedback
INSERT INTO feedback (id, student_id, subject_id, professor_id, category, rating, comments, is_anonymous, status) VALUES
  (1, 1, 1, 1, 'course', 5, 'The live SQL query lab walkthroughs make normalization concepts super intuitive.', 0, 'reviewed'),
  (2, 2, 2, 2, 'faculty', 5, 'Clear explanation of paging and virtual memory algorithms.', 1, 'submitted')
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- 25. Approval Requests (Pending for CSE HOD)
INSERT INTO approval_requests (id, requester_user_id, department_id, request_type, target_table, target_record_id, title, proposed_payload, reason, status) VALUES
  (1, 5, 1, 'attendance_correction', 'attendance', 1, 'Mark Aarav Patel On-Duty for Nov 24 CN Class', JSON_OBJECT('student_id', 1, 'subject_id', 3, 'attendance_date', '2026-11-24', 'period_number', 1, 'status', 'on_duty'), 'Student submitted verified IEEE workshop participation certificate.', 'pending'),
  (2, 4, 1, 'timetable_change', 'timetables', 10, 'Swap CS501 Thursday Tutorial to TB-305 Smart Room', JSON_OBJECT('timetable_id', 10, 'room_number', 'TB-305', 'start_time', '10:00:00', 'end_time', '11:00:00'), 'Need projector & lab terminals for live B+ tree demonstration.', 'pending'),
  (3, 4, 1, 'marks_correction', 'internal_marks', 1, 'Update CS501 IA2 marks for Aarav Patel (24 -> 25)', JSON_OBJECT('internal_mark_id', 1, 'ia2_marks', 25.0, 'total_internal', 45.0), 'Re-totaling correction verified on answer script Q3b.', 'pending')
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- 26. Study Planner Tasks
INSERT INTO study_planner_tasks (user_id, subject_id, title, notes, due_date, priority, is_completed) VALUES
  (7, 2, 'Complete Round Robin C++ implementation', 'Test with 5 processes and export Gantt chart.', '2026-12-14 20:00:00', 'high', 0),
  (7, 3, 'Revise TCP Congestion Control notes', 'Focus on AIMD and slow start thresholds.', '2026-12-13 18:00:00', 'medium', 0),
  (7, 1, 'Attempt DBMS Normalization Quiz', 'Review Module 2 slides before starting 10-min timer.', '2026-12-11 21:00:00', 'high', 0);

-- 27. Audit Logs & System Settings
INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address) VALUES
  (1, 'SYSTEM_SEED', 'system', 'initial', NULL, JSON_OBJECT('version', '1.0.0', 'departments', 2), '127.0.0.1'),
  (4, 'MARKS_ENTRY', 'internal_marks', '1', NULL, JSON_OBJECT('student_usn', '1CS24CS001', 'subject', 'CS501', 'total_internal', 44.0), '127.0.0.1');

INSERT INTO system_settings (setting_key, setting_value, description, updated_by) VALUES
  ('institution_name', 'CampusSphere Institute of Technology', 'Official university / college display name', 1),
  ('low_attendance_threshold', '75', 'Minimum attendance percentage required before warning alert', 1),
  ('max_upload_mb', '10', 'Maximum allowed file upload size in MB', 1),
  ('allow_student_profile_edit', 'true', 'Allow students to update phone, address and guardian phone', 1)
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);
