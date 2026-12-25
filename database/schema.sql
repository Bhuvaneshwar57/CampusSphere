-- ============================================================================
-- CampusSphere - Smart Student Learning Portal
-- Normalized Relational MySQL Database Schema (InnoDB, utf8mb4)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS campussphere
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campussphere;

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(32) NOT NULL UNIQUE,
  display_name VARCHAR(64) NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Users (Central authentication & profile identity)
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id INT UNSIGNED NOT NULL,
  username VARCHAR(64) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(24) NULL,
  avatar_url VARCHAR(255) NULL,
  theme_preference ENUM('light', 'dark') DEFAULT 'light',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT,
  INDEX idx_users_role (role_id),
  INDEX idx_users_active (is_active),
  INDEX idx_users_name (full_name)
) ENGINE=InnoDB;

-- 3. Departments
CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(16) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL UNIQUE,
  building VARCHAR(80) NULL,
  established_year YEAR NULL,
  description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Academic Years
CREATE TABLE IF NOT EXISTS academic_years (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label VARCHAR(32) NOT NULL UNIQUE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Semesters
CREATE TABLE IF NOT EXISTS semesters (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  academic_year_id INT UNSIGNED NOT NULL,
  number TINYINT UNSIGNED NOT NULL,
  name VARCHAR(48) NOT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_semesters_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
  UNIQUE KEY uq_semester_ay_num (academic_year_id, number)
) ENGINE=InnoDB;

-- 6. Sections
CREATE TABLE IF NOT EXISTS sections (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  name VARCHAR(16) NOT NULL,
  room_number VARCHAR(32) NULL,
  capacity INT UNSIGNED DEFAULT 60,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sections_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_sections_sem FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE,
  UNIQUE KEY uq_section_dept_sem_name (department_id, semester_id, name)
) ENGINE=InnoDB;

-- 7. Students
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  usn VARCHAR(32) NOT NULL UNIQUE,
  admission_number VARCHAR(32) NOT NULL UNIQUE,
  department_id INT UNSIGNED NOT NULL,
  current_semester_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  batch_year YEAR NOT NULL,
  dob DATE NULL,
  gender ENUM('Male', 'Female', 'Other') NULL,
  blood_group VARCHAR(8) NULL,
  guardian_name VARCHAR(120) NULL,
  guardian_phone VARCHAR(24) NULL,
  address TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_students_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_students_sem FOREIGN KEY (current_semester_id) REFERENCES semesters(id) ON DELETE RESTRICT,
  CONSTRAINT fk_students_sec FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE RESTRICT,
  INDEX idx_students_dept_sem_sec (department_id, current_semester_id, section_id)
) ENGINE=InnoDB;

-- 8. Professors
CREATE TABLE IF NOT EXISTS professors (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  faculty_id VARCHAR(32) NOT NULL UNIQUE,
  department_id INT UNSIGNED NOT NULL,
  designation VARCHAR(80) NOT NULL DEFAULT 'Assistant Professor',
  qualification VARCHAR(120) NULL,
  specialization VARCHAR(160) NULL,
  joining_date DATE NULL,
  cabin_number VARCHAR(32) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_professors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_professors_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  INDEX idx_professors_dept (department_id)
) ENGINE=InnoDB;

-- 9. HODs (Heads of Department - one active HOD per department)
CREATE TABLE IF NOT EXISTS hods (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  faculty_id VARCHAR(32) NOT NULL UNIQUE,
  department_id INT UNSIGNED NOT NULL UNIQUE,
  qualification VARCHAR(120) NULL,
  appointed_date DATE NULL,
  office_room VARCHAR(32) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_hods_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_hods_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 10. Subjects
CREATE TABLE IF NOT EXISTS subjects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(24) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  credits DECIMAL(3,1) NOT NULL DEFAULT 4.0,
  subject_type ENUM('theory', 'lab', 'elective', 'project') NOT NULL DEFAULT 'theory',
  syllabus_summary TEXT NULL,
  syllabus_file_url VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_subjects_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_subjects_sem FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE RESTRICT,
  INDEX idx_subjects_dept_sem (department_id, semester_id)
) ENGINE=InnoDB;

-- 11. Student Enrollments
CREATE TABLE IF NOT EXISTS student_enrollments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  academic_year_id INT UNSIGNED NOT NULL,
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_enroll_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_enroll_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_enroll_sem FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE RESTRICT,
  CONSTRAINT fk_enroll_sec FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE RESTRICT,
  CONSTRAINT fk_enroll_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_student_subject_sem (student_id, subject_id, semester_id),
  INDEX idx_enroll_subject_sec (subject_id, section_id)
) ENGINE=InnoDB;

-- 12. Professor Subject Assignments
CREATE TABLE IF NOT EXISTS professor_subjects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  professor_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  academic_year_id INT UNSIGNED NOT NULL,
  weekly_hours TINYINT UNSIGNED NOT NULL DEFAULT 4,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ps_prof FOREIGN KEY (professor_id) REFERENCES professors(id) ON DELETE CASCADE,
  CONSTRAINT fk_ps_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_ps_sem FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ps_sec FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ps_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_prof_sub_sec_ay (professor_id, subject_id, section_id, academic_year_id),
  INDEX idx_ps_prof (professor_id),
  INDEX idx_ps_sub_sec (subject_id, section_id)
) ENGINE=InnoDB;

-- 13. Attendance
CREATE TABLE IF NOT EXISTS attendance (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  attendance_date DATE NOT NULL,
  period_number TINYINT UNSIGNED NOT NULL DEFAULT 1,
  status ENUM('present', 'absent', 'on_duty') NOT NULL,
  remarks VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_section FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE RESTRICT,
  CONSTRAINT fk_att_prof FOREIGN KEY (professor_id) REFERENCES professors(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_att_entry (student_id, subject_id, attendance_date, period_number),
  INDEX idx_att_sub_sec_date (subject_id, section_id, attendance_date),
  INDEX idx_att_student_sub (student_id, subject_id)
) ENGINE=InnoDB;

-- 14. Timetables
CREATE TABLE IF NOT EXISTS timetables (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday') NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room_number VARCHAR(32) NOT NULL,
  session_type ENUM('lecture', 'lab', 'tutorial') NOT NULL DEFAULT 'lecture',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tt_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_tt_sem FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE,
  CONSTRAINT fk_tt_sec FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE,
  CONSTRAINT fk_tt_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_tt_prof FOREIGN KEY (professor_id) REFERENCES professors(id) ON DELETE CASCADE,
  INDEX idx_tt_sec_day (section_id, day_of_week),
  INDEX idx_tt_prof_day (professor_id, day_of_week)
) ENGINE=InnoDB;

-- 15. Study Materials
CREATE TABLE IF NOT EXISTS study_materials (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NULL,
  module_number TINYINT UNSIGNED NOT NULL DEFAULT 1,
  module_title VARCHAR(140) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  material_type ENUM('notes', 'pdf', 'ppt', 'video', 'pyq', 'syllabus') NOT NULL DEFAULT 'notes',
  file_url VARCHAR(255) NULL,
  file_name VARCHAR(255) NULL,
  file_size_bytes INT UNSIGNED NULL,
  external_url VARCHAR(500) NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sm_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_sm_prof FOREIGN KEY (professor_id) REFERENCES professors(id) ON DELETE RESTRICT,
  CONSTRAINT fk_sm_sec FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
  INDEX idx_sm_sub_mod (subject_id, module_number),
  INDEX idx_sm_type (material_type)
) ENGINE=InnoDB;

-- 16. Assignments
CREATE TABLE IF NOT EXISTS assignments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  instructions TEXT NOT NULL,
  max_marks DECIMAL(5,2) NOT NULL DEFAULT 20.00,
  due_date DATETIME NOT NULL,
  attachment_url VARCHAR(255) NULL,
  attachment_name VARCHAR(255) NULL,
  allow_resubmission TINYINT(1) NOT NULL DEFAULT 1,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_asg_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_asg_sec FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE,
  CONSTRAINT fk_asg_prof FOREIGN KEY (professor_id) REFERENCES professors(id) ON DELETE RESTRICT,
  INDEX idx_asg_sub_sec_due (subject_id, section_id, due_date)
) ENGINE=InnoDB;

-- 17. Assignment Submissions
CREATE TABLE IF NOT EXISTS assignment_submissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  file_url VARCHAR(255) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  student_notes TEXT NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  marks_obtained DECIMAL(5,2) NULL,
  feedback TEXT NULL,
  status ENUM('submitted', 'evaluated', 'resubmit_requested', 'late') NOT NULL DEFAULT 'submitted',
  evaluated_by INT UNSIGNED NULL,
  evaluated_at TIMESTAMP NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sub_asg FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_eval FOREIGN KEY (evaluated_by) REFERENCES professors(id) ON DELETE SET NULL,
  UNIQUE KEY uq_asg_student (assignment_id, student_id),
  INDEX idx_sub_status (status)
) ENGINE=InnoDB;

-- 18. Internal Marks
CREATE TABLE IF NOT EXISTS internal_marks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  ia1_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  ia2_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  ia3_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  assignment_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  lab_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  total_internal DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  max_internal DECIMAL(5,2) NOT NULL DEFAULT 50.00,
  is_locked TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_im_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_im_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_im_sem FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE RESTRICT,
  CONSTRAINT fk_im_prof FOREIGN KEY (professor_id) REFERENCES professors(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_im_student_sub_sem (student_id, subject_id, semester_id),
  INDEX idx_im_sub_sem (subject_id, semester_id)
) ENGINE=InnoDB;

-- 19. Examinations
CREATE TABLE IF NOT EXISTS examinations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  academic_year_id INT UNSIGNED NOT NULL,
  semester_id INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  name VARCHAR(140) NOT NULL,
  exam_type ENUM('internal', 'semester', 'practical', 'supplementary') NOT NULL DEFAULT 'semester',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('upcoming', 'ongoing', 'published') NOT NULL DEFAULT 'upcoming',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_exam_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE RESTRICT,
  CONSTRAINT fk_exam_sem FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE RESTRICT,
  CONSTRAINT fk_exam_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  INDEX idx_exam_dept_sem (department_id, semester_id)
) ENGINE=InnoDB;

-- 20. Examination Results
CREATE TABLE IF NOT EXISTS examination_results (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  examination_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  internal_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  external_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  total_marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  max_marks DECIMAL(5,2) NOT NULL DEFAULT 100.00,
  grade VARCHAR(4) NOT NULL,
  grade_points DECIMAL(4,2) NOT NULL DEFAULT 0.00,
  credits_earned DECIMAL(3,1) NOT NULL DEFAULT 0.0,
  result_status ENUM('pass', 'fail', 'absent') NOT NULL DEFAULT 'pass',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_res_exam FOREIGN KEY (examination_id) REFERENCES examinations(id) ON DELETE CASCADE,
  CONSTRAINT fk_res_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_res_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_res_exam_stu_sub (examination_id, student_id, subject_id),
  INDEX idx_res_student (student_id)
) ENGINE=InnoDB;

-- 21. Quizzes
CREATE TABLE IF NOT EXISTS quizzes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  time_limit_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  total_marks DECIMAL(5,2) NOT NULL DEFAULT 10.00,
  start_time DATETIME NULL,
  end_time DATETIME NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_quiz_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_quiz_sec FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE,
  CONSTRAINT fk_quiz_prof FOREIGN KEY (professor_id) REFERENCES professors(id) ON DELETE RESTRICT,
  INDEX idx_quiz_sub_sec (subject_id, section_id)
) ENGINE=InnoDB;

-- 22. Quiz Questions
CREATE TABLE IF NOT EXISTS quiz_questions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quiz_id INT UNSIGNED NOT NULL,
  question_text TEXT NOT NULL,
  marks DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  question_order SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_qq_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
  INDEX idx_qq_quiz (quiz_id)
) ENGINE=InnoDB;

-- 23. Quiz Options
CREATE TABLE IF NOT EXISTS quiz_options (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  question_id INT UNSIGNED NOT NULL,
  option_text VARCHAR(500) NOT NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_qo_question FOREIGN KEY (question_id) REFERENCES quiz_questions(id) ON DELETE CASCADE,
  INDEX idx_qo_question (question_id)
) ENGINE=InnoDB;

-- 24. Quiz Attempts
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quiz_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP NULL,
  score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  max_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  status ENUM('in_progress', 'completed') NOT NULL DEFAULT 'in_progress',
  CONSTRAINT fk_qa_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
  CONSTRAINT fk_qa_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE KEY uq_qa_quiz_student (quiz_id, student_id)
) ENGINE=InnoDB;

-- 25. Quiz Answers
CREATE TABLE IF NOT EXISTS quiz_answers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  attempt_id INT UNSIGNED NOT NULL,
  question_id INT UNSIGNED NOT NULL,
  selected_option_id INT UNSIGNED NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  marks_awarded DECIMAL(4,2) NOT NULL DEFAULT 0.00,
  CONSTRAINT fk_qans_attempt FOREIGN KEY (attempt_id) REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  CONSTRAINT fk_qans_question FOREIGN KEY (question_id) REFERENCES quiz_questions(id) ON DELETE CASCADE,
  CONSTRAINT fk_qans_option FOREIGN KEY (selected_option_id) REFERENCES quiz_options(id) ON DELETE SET NULL,
  UNIQUE KEY uq_qans_attempt_q (attempt_id, question_id)
) ENGINE=InnoDB;

-- 26. Announcements
CREATE TABLE IF NOT EXISTS announcements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  author_user_id INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED NULL,
  semester_id INT UNSIGNED NULL,
  section_id INT UNSIGNED NULL,
  target_role ENUM('all', 'student', 'professor', 'hod') NOT NULL DEFAULT 'all',
  title VARCHAR(180) NOT NULL,
  content TEXT NOT NULL,
  priority ENUM('normal', 'important', 'urgent') NOT NULL DEFAULT 'normal',
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ann_author FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ann_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_ann_sem FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE SET NULL,
  CONSTRAINT fk_ann_sec FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
  INDEX idx_ann_scope (target_role, department_id, created_at)
) ENGINE=InnoDB;

-- 27. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  category ENUM('attendance', 'assignment', 'exam', 'material', 'announcement', 'approval', 'quiz', 'system') NOT NULL DEFAULT 'system',
  title VARCHAR(160) NOT NULL,
  message VARCHAR(500) NOT NULL,
  link VARCHAR(255) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notif_user_read (user_id, is_read, created_at)
) ENGINE=InnoDB;

-- 28. Messages (Direct Messages & Academic Doubts)
CREATE TABLE IF NOT EXISTS messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sender_id INT UNSIGNED NOT NULL,
  receiver_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NULL,
  thread_type ENUM('direct', 'doubt') NOT NULL DEFAULT 'direct',
  subject_line VARCHAR(180) NOT NULL,
  body TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_msg_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_msg_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL,
  INDEX idx_msg_participants (sender_id, receiver_id, created_at),
  INDEX idx_msg_receiver_unread (receiver_id, is_read)
) ENGINE=InnoDB;

-- 29. Events (Events, Placements, Internships, Exam Schedules)
CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NULL,
  created_by INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  category ENUM('event', 'placement', 'internship', 'workshop', 'exam_schedule') NOT NULL DEFAULT 'event',
  description TEXT NOT NULL,
  event_date DATETIME NOT NULL,
  end_date DATETIME NULL,
  location VARCHAR(160) NULL,
  organizer VARCHAR(140) NULL,
  registration_link VARCHAR(500) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_evt_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_evt_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_evt_cat_date (category, event_date)
) ENGINE=InnoDB;

-- 30. Feedback
CREATE TABLE IF NOT EXISTS feedback (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NULL,
  professor_id INT UNSIGNED NULL,
  category ENUM('course', 'faculty', 'infrastructure', 'portal') NOT NULL DEFAULT 'course',
  rating TINYINT UNSIGNED NOT NULL,
  comments TEXT NOT NULL,
  is_anonymous TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('submitted', 'reviewed') NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_fb_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_fb_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL,
  CONSTRAINT fk_fb_prof FOREIGN KEY (professor_id) REFERENCES professors(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 31. Approval Requests (Attendance correction, Timetable change, Marks correction)
CREATE TABLE IF NOT EXISTS approval_requests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requester_user_id INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  request_type ENUM('attendance_correction', 'timetable_change', 'marks_correction') NOT NULL,
  target_table VARCHAR(64) NOT NULL,
  target_record_id INT UNSIGNED NULL,
  title VARCHAR(180) NOT NULL,
  proposed_payload JSON NOT NULL,
  reason TEXT NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  reviewed_by INT UNSIGNED NULL,
  review_notes TEXT NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_appr_req_user FOREIGN KEY (requester_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_appr_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_appr_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_appr_dept_status (department_id, status)
) ENGINE=InnoDB;

-- 32. Library Books
CREATE TABLE IF NOT EXISTS library_books (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  isbn VARCHAR(32) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  author VARCHAR(160) NOT NULL,
  category VARCHAR(80) NOT NULL,
  department_id INT UNSIGNED NULL,
  total_copies INT UNSIGNED NOT NULL DEFAULT 1,
  available_copies INT UNSIGNED NOT NULL DEFAULT 1,
  shelf_location VARCHAR(48) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_lib_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  INDEX idx_lib_title (title),
  INDEX idx_lib_cat (category)
) ENGINE=InnoDB;

-- 33. Library Issues
CREATE TABLE IF NOT EXISTS library_issues (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  book_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  issued_date DATE NOT NULL,
  due_date DATE NOT NULL,
  returned_date DATE NULL,
  fine_amount DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  status ENUM('issued', 'returned', 'overdue') NOT NULL DEFAULT 'issued',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_li_book FOREIGN KEY (book_id) REFERENCES library_books(id) ON DELETE CASCADE,
  CONSTRAINT fk_li_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  INDEX idx_li_student_status (student_id, status)
) ENGINE=InnoDB;

-- 34. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id VARCHAR(64) NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_audit_entity (entity_type, entity_id),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;

-- 35. Supporting: Study Material Bookmarks
CREATE TABLE IF NOT EXISTS study_material_bookmarks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  material_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bm_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_bm_material FOREIGN KEY (material_id) REFERENCES study_materials(id) ON DELETE CASCADE,
  UNIQUE KEY uq_bm_student_mat (student_id, material_id)
) ENGINE=InnoDB;

-- 36. Supporting: Personal Study Planner & Reminders
CREATE TABLE IF NOT EXISTS study_planner_tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NULL,
  title VARCHAR(180) NOT NULL,
  notes TEXT NULL,
  due_date DATETIME NULL,
  priority ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
  is_completed TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_spt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_spt_sub FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL,
  INDEX idx_spt_user_due (user_id, is_completed, due_date)
) ENGINE=InnoDB;

-- 37. Supporting: Password Reset Tokens
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_prt_user (user_id)
) ENGINE=InnoDB;

-- 38. Supporting: System Settings
CREATE TABLE IF NOT EXISTS system_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value TEXT NOT NULL,
  description VARCHAR(255) NULL,
  updated_by INT UNSIGNED NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sys_updater FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
