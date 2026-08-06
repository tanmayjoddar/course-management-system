1 | P a g e
University Institute of Technology
Burdwan University
Paper Code: PCC-IT651
Objective: Course Management System
Subject:Software Engineering Lab
Semester: 6
th
Session: 2023-27
Team Members:
1.Ankita Ghosh- 2023-3017
2.Vinit Kumar Sharma- 2023-3018
3.Tanmay Joddar- 2023-3020
4.Adrish Das- 2023-3021
5.Neha Niyogi- 2023-3022
2 | P a g e
COURSE MANAGEMENT SYSTEM
SOFTWARE REQUIREMENTS SPECIFICATION DOCUMENT
Project Presented By:
6th Semester Students, IT Department
Team Members:
• Ankita Ghosh (2023-3017)
• Vinit Kumar Sharma (2023-3018)
• Tanmay Joddar (2023-3020)
• Adrish Das (2023-3021)
• Neha Niyogi (2023-3022)
Under The Guidance of:
MR. DIBYADEEP NANDI SIR
College:
University Institute of Technology, Burdwan University
3 | P a g e
INDEX
1. Introduction
1.1 Purpose
1.2 Overview
1.3 Environmental Characteristics
2. Goals of Implementation
2.1 Functional Goals
2.2 Performance Goals
2.3 Security Goals
2.4 Usability Goals
2.5 Reliability Goals
2.6 Scalability Goals
3. Functional Requirements
3.1 Administrator
3.1.1 User and Account Management
3.1.2 Course Monitoring and Reporting
3.2 Instructor
3.2.1 Course and Content Management
3.2.2 Grade and Student Management
3.3 Student
3.3.1 Registration and Course Enrollment
3.3.2 Assignment and Academic Access
3.4 Department Staff
3.4.1 Scheduling and Record Management
3.5 Group Project Coordinator /Instructor Role
3.5.1 Group Management
3.6 Examination Module
3.6.1 Online Quiz Management
4. Non-Functional Requirements
4.1 External Interfaces
4.2 User Interface
4.3 Software Interface
4.4 Communication Interface
5. Behavioural Description
5.1 System
5.2 Events and Actions
5.2.1
5.2.2
5.2.3
5.2.4
5.2.5
5.2.6
5.2.7
5.2.8
5.2.9
5.2.10
5.2.11
5.2.12
4 | P a g e
1. INTRODUCTION
1.1 Purpose
The purpose of this document is to describe the requirements
of the Course Management System. It explains the system
functionality and helps in proper development and
maintenance.
Points:
• Definessystem requirements clearly
• Guides developers during development
• Supports testing and validation
• Provides proper documentation
• Helps in future maintenance
.1.2 Overview
The Course Management System is an online platform that
allows students to enroll in courses and access study
materials. It also provides administrative control for managing
courses and users.
Key Features:
• Online course enrollment system
• Student and admin management
• Access to course materials
• Progresstracking system
5 | P a g e
1.3 Environmental Characteristics
1.3.1 Hardware
The system requires basic hardware componentsto operate
efficiently.
• Computer or Laptop
• Minimum 4GB RAM
• Basic processor
• Storage for data
1.3.2 Software
The system operates using standard software tools and
technologies.
• Web browser (Chrome, Edge, etc.)
• Internet connection
• Backend server
1.3.3 People
Different users interact with the system based on their roles.
• Students use the system for enrollment
• Admin manages courses and users
• Users should have basic computer knowledge
6 | P a g e
2. GOALS OF IMPLEMENTATION
2.1 Functional Goals
The system should perform all required operations such as
course enrollment and user management.
• Provide course enrollment functionality
• Manage users and courses
• Ensure correct system operations
2.2 Performance Goals
The system should provide fast and efficient performance.
• Quick response to user requests
• Handle multiple users simultaneously
2.3 Security Goals
The system must ensure data security and safe access.
• Secure login system
• Protect user data
• Prevent unauthorized access
2.4 Usability Goals
The system should be easy to use and understand.
• Simple and user-friendly interface
• Easy navigation
• Clear instructions
7 | P a g e
2.5 Reliability Goals
The system should work consistently without failures.
• Proper error handling
• Safe data storage
• Stable performance
2.6 Scalability Goals
• Future expansion
3. FUNCTIONAL REQUIREMENTS
R->1 Administrator
The Administrator is the primary authority of the Course
Management System and is responsible for managing and
controlling all system operations. This user class has complete
access to all modules and functionalities of the system. The
administrator ensures smooth operation, data integrity, and
proper management of users, courses, and academic
resources.
R->1:1 User and Account Management
Description:
The system shall allow the administrator to manage all user
accounts within the Course Management System. This
includes the ability to create, update, and delete user profiles
8 | P a g e
such as students, instructors, and department staff. The
administrator shall be able to assign roles and permissions to
each user, ensuring that access to system functionalities is
controlled according to responsibilities. The system must
maintain a record of all user activities for accountability and
traceability.
Input:
User details(name, department, email, contact information),
login credentials, role type, and permission level for each
account being created or updated.
Output:
Confirmation of account creation, updated user profile
records, assigned role confirmations, and activity log entries
stored in the system database.
R->1:2 Course Monitoring and Reporting
Description:
The system shall provide the administrator with tools to
monitor overall academic operations. This includes access to
reports such as student enrolment statistics, course
completion summaries, instructor workload reports, and
system usage data. The administrator shall be able to
generate, view, and export reports in structured formats for
analysis and decision-making.
9 | P a g e
Input:
Report type selection, date range filters, department filters,
and export format preferences (PDF, Excel, etc.).
Output:
Generated reports with enrolment data, academic summaries,
instructor statistics, downloadable files, and real-time
dashboard information.
R->2 Instructor
The instructor is a key user of the system who manages
teaching-related activities and interacts with student
academic data. The system must provide instructors with
efficient and secure access to courses, assignments, grades,
and student records.
R->2:1 Course and Content Management
Description:
The system shall allow instructors to create and manage
course content, including lecture materials, announcements,
assignments, and schedules. Instructors shall be able to
modify course details and upload learning resources for
students.
Input:
Instructor login credentials, course details, syllabus
10 | P a g e
documents, lecture files, assignment instructions, and
schedules.
Output:
Updated course pages, uploaded materials available to
students, assignment notifications, and revised schedules.
R->2:2 Grade and Student Management
Description:
The system shall enable instructors to view enrolled students,
evaluate assignments, record grades, and provide feedback.
All grade recordsshall be securely stored and linked to the
respective student profile.
Input:
Student ID, assignmentsubmissions, marks, comments,
attendance data, and performance notes.
Output:
Updated gradebook, feedback visible to students, attendance
records, and academic progress reports.
R->3 Student
The student is an end-user of the Course Management System
who interacts with the system to manage academic activities.
Students can access the system through a web browser on any
11 | P a g e
device to enroll in courses, submit assignments, and track
progress.
R->3:1 Registration and Course Enrollment
Description:
The system shall allow studentsto register, log in securely, and
enroll in available courses. Students shall be able to browse
course catalogues, confirm enrollment, and view registered
courses.
Input:
Student personal details, login credentials, selected course
IDs, and semester information.
Output:
Registered student account, confirmed course enrollment,
updated student timetable, and enrollment notifications.
R->3:2 Assignment and Academic Access
Description:
The system shall enable students to submit assignments,
attempt quizzes, view grades, and access learning materials.
Students shall also be able to track academic progress and
receive feedback from instructors.
12 | P a g e
Input:
Student login credentials, uploaded assignment files, quiz
responses, and course selection.
Output:
Submission confirmation, quizresults, displayed grades,
instructor feedback, and progress summaries.
R->4 Department Staff
The Department Staff is responsible for assisting in academic
administration. This user manages schedules, course
allocations, and student records within the department.
R->4:1 Scheduling and Record Management
Description:
The system shall allow department staff to create class
schedules, allocate instructors to courses, and maintain
departmentalstudent records. The system shallsupport
updates to timetables and course availability.
Input:
Course schedules, instructor allocation data, classroom
details, and student academic records.
Output:
Updated timetables, instructor assignments, maintained
student records, and scheduling reports.
13 | P a g e
R->5 Group Project Coordinator / Instructor Role
This role manages collaborative learning activities, especially
important for large classes with project-based courses.
R->5:1 Group Management
Description:
The system shall support group creation, student allocation
into teams, project topic assignment, and monitoring of group
progress. Instructors shall be able to review team submissions
and collaboration activity.
Input:
Course ID, student lists, team sizes, project topics, and
submission files.
Output:
Created student groups, assigned projects, progresstracking
data, and team evaluation reports.
R->6 Examination Module
The Examination Module manages quizzes and online
assessments for students.
R->6:1 Online Quiz Management
Description:
The system shall provide facilities for creating, scheduling, and
14 | P a g e
conducting online quizzes. The system shall automatically
evaluate objective-type questions and store resultssecurely.
Input:
Quiztitle, questions, answer keys, time duration, student
responses, and schedule details.
Output:
Quiz availability notifications, calculated scores,stored results,
and performance analytics.
15 | P a g e
4. NON-FUNCTIONAL REQUIREMENTS
4.1 External Interfaces
The system interacts with external services and requires
internet connectivity.
• Internet connection required
• API integration support
4.2 User Interface
The interface should be simple and easy to use.
• Clean and simple design
• Easy navigation
• User-friendly layout
4.3 Software Interface
The system interacts with backend technologies and
databases.
• Database connection (MySQL)
• Backend integration
4.4 Communication Interface
The system uses standard communication protocols.
• Uses HTTP/HTTPS
• Secure data transfer
• Supports real-time updates
16 | P a g e
5. BEHAVIORAL DESCRIPTION
5.1 System
The Course Management System (CMS) is a software
application designed to manage and automate the academic
operations of a university or educational institution. The
system provides a centralized platform for handling course
creation, student enrollment, assignment submission, grade
management, quizzes, and academic reporting.
The system behaves as a role-based, interactive platform
where different users (Administrator, Instructor, Student, and
Department Staff) perform specific tasks according to their
access rights.
System Behaviour includes:
• The system authenticates users before allowing access.
• It maintains a secure and organized database of student,
instructor, and course records.
• It processes user requests such as course enrollment,
assignment submission, grading, and report generation in real
time.
• The system ensures data consistency and prevents
duplication.
• It provides timely notifications and alerts for important
academic activities.
• It handles multiple users simultaneously without
performance degradation.
• It ensures data security through encryption and access
17 | P a g e
control.
• The system logs all activities for auditing and monitoring
purposes.
5.2 Events and Actions
Thissection describes how the system responds to different
events by performing corresponding actions.
5.2.1 Login Event
• Event: User enters username and password
• Action:
o Validate credentials
o Grant access if correct
o Deny access and display error if incorrect
5.2.2 Student Registration Event
• Event: New student details are submitted
• Action:
o Validate input data
o Generate unique student ID
o Store details in database
5.2.3 Course Creation Event
• Event: Administrator or instructor creates a new course
• Action:
o Validate course details
18 | P a g e
o Generate unique course ID
o Store course information in database
5.2.4 Course Enrollment Event
• Event: Student requests enrollment in a course
• Action:
o Check course availability
o Confirm eligibility
o Update enrollment records
o Send confirmation notification
5.2.5 Assignment Submission Event
• Event: Student uploads assignment file
• Action:
o Validate file format and deadline
o Store submission securely
o Notify instructor
5.2.6 Quiz Attempt Event
• Event: Student starts online quiz
• Action:
o Load quiz questions
o Track time duration
o Save responses automatically
5.2.7 Quiz Completion Event
• Event: Student submits quiz
• Action:
o Evaluate objective answers
19 | P a g e
o Calculate score
o Store result in database
5.2.8 Grade Entry Event
• Event: Instructor enters student grades
• Action:
o Validate marks
o Update grade records
o Notify student
5.2.9 Group Creation Event
• Event: Instructor creates project groups
• Action:
o Allocate studentsinto groups
o Assign project topics
o Update group records
5.2.10 Report Generation Event
• Event: User requests academic report
• Action:
o Retrieve relevant data
o Generate report
o Display or export report
5.2.11 Notification Event
• Event: Important academic update occurs
• Action:
o Send alerts to users
o Update dashboard notifications
20 | P a g e
5.2.12 Error Event
• Event: System error occurs
• Action:
o Display error message
o Log error details
o Attempt recovery
21 | P a g e
COURSE MANAGEMENT SYSTEM
(DATA FLOW DIAGRAM)
CONTEXT LEVEL DIAGRAM (LEVEL 0)
22 | P a g e
DFD LEVEL 1
23 | P a g e
DFD LEVEL 2: Administrator
DFD LEVEL 2: Instructor
24 | P a g e
DFD LEVEL 2: Student
DFD LEVEL 2: Department Staff
25 | P a g e
DFD LEVEL 2: Group Project Coordinator / Instructor Role
DFD LEVEL 2: Examination Model
