export type UserRole = 'admin' | 'kajur' | 'guru' | 'siswa' | 'external_mentor';

export type AccountStatus = 'pending' | 'active' | 'suspended' | 'rejected';

export interface User {
  id: string;
  nama: string;
  email: string;
  role: UserRole;
  avatar_url?: string;
  phone?: string | null;
  account_status?: AccountStatus;
  show_in_leaderboard?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  nama: string;
  kode: string;
  deskripsi?: string;
  owner_id?: string | null;
  department_id?: string | null;
  grade_level?: 10 | 11 | 12 | null;
  learning_outcomes?: string | null;
  is_active?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Classroom {
  id: string;
  nama: string;
  kode: string;
  guru_id: string;
  subject_id: string;
  semester: string;
  tahun_ajaran: string;
  department_id?: string | null;
  academic_year_id?: string | null;
  grade_level?: 10 | 11 | 12 | null;
  homeroom_teacher_id?: string | null;
  status?: 'active' | 'inactive' | 'archived';
  created_at: string;
  updated_at?: string;
}

export interface ClassroomMember {
  id: string;
  classroom_id: string;
  student_id: string;
  joined_at: string;
  status?: 'active' | 'inactive' | 'left';
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string;
  profile_id: string;
  nisn?: string | null;
  nis?: string | null;
  entry_year?: number | null;
  student_status: 'active' | 'inactive' | 'graduated' | 'transferred';
  created_at: string;
  updated_at: string;
}

export interface Teacher {
  id: string;
  profile_id: string;
  nip?: string | null;
  expertise?: string | null;
  teacher_status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface DepartmentManager {
  id: string;
  profile_id: string;
  employee_number?: string | null;
  department_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AcademicYear {
  id: string;
  year_name: string;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Semester {
  id: string;
  academic_year_id: string;
  semester_name: 'ganjil' | 'genap';
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubjectPrerequisite {
  id: string;
  subject_id: string;
  prerequisite_subject_id: string;
  requirement_note?: string | null;
  created_at: string;
}

export interface TeachingAssignment {
  id: string;
  teacher_id: string;
  subject_id: string;
  classroom_id: string;
  semester_id?: string | null;
  assignment_status: 'active' | 'inactive' | 'completed';
  created_at: string;
  updated_at: string;
}

export interface LearningClass {
  id: string;
  teaching_assignment_id: string;
  classroom_id: string;
  teacher_id: string;
  subject_id: string;
  class_name: string;
  class_code?: string | null;
  description?: string | null;
  status: 'active' | 'inactive' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface LearningClassMember {
  id: string;
  learning_class_id: string;
  student_id: string;
  joined_at: string;
  status: 'active' | 'inactive' | 'left';
}

export interface Module {
  id: string;
  subject_id: string;
  teacher_id: string;
  classroom_id?: string;
  title: string;
  description?: string;
  learning_objectives?: string;
  prerequisite?: string;
  materi_pokok?: string;
  pertanyaan_pemantik?: string;
  references?: string;
  youtube_url?: string;
  document_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Material {
  id: string;
  module_id?: string;
  classroom_id?: string;
  title: string;
  description?: string;
  file_type?: 'pdf' | 'docx' | 'ppt' | 'youtube';
  file_url?: string;
  youtube_url?: string;
  created_at: string;
}

export interface MaterialProgress {
  id: string;
  material_id: string;
  student_id: string;
  completed_at: string;
}

export interface RubricCriterion {
  id: string;
  assessment_id: string;
  criterion: string;
  max_score: number;
  order_index: number;
  created_at: string;
}

export interface RubricScore {
  criterion: string;
  score: number;
  max_score: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  event_date: string;
  event_type: 'academic' | 'exam' | 'holiday' | 'assignment' | 'other';
  classroom_id?: string;
  created_by: string;
  created_at: string;
}

export type AssessmentType = 'pretest' | 'post-test' | 'quiz' | 'lkpd' | 'tugas';

export interface Assessment {
  id: string;
  module_id: string;
  classroom_id: string;
  type: AssessmentType;
  title: string;
  description?: string;
  deadline?: string;
  max_score: number;
  attachment_url?: string;
  created_at: string;
}

export type QuestionType = 'paragraph' | 'multiple_choice';
export type MediaType = 'image' | 'video' | 'link';

export interface AssessmentQuestion {
  id: string;
  assessment_id: string;
  question_text: string;
  question_type: QuestionType;
  options: string[];
  correct_answer?: string;
  media_url?: string;
  media_type?: MediaType;
  order_index: number;
  created_at: string;
}

export interface Submission {
  id: string;
  assessment_id: string;
  student_id: string;
  file_url?: string;
  file_type?: string;
  submitted_at: string;
  score?: number;
  feedback?: string;
  graded_at?: string;
  graded_by?: string;
  rubric_scores?: RubricScore[] | null;
}

export interface StudentAnswer {
  id: string;
  assessment_id: string;
  student_id: string;
  question_id: string;
  answer?: string;
  created_at: string;
}

export interface Announcement {
  id: string;
  classroom_id: string | null;
  teacher_id: string;
  title: string;
  content: string;
  created_at: string;
}

export interface Schedule {
  id: string;
  classroom_id: string | null;
  subject_id?: string | null;
  teacher_id?: string | null;
  title: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room?: string | null;
  created_by: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'announcement' | 'material' | 'assessment' | 'grade' | 'info';
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  description: string;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      users: {
        Row: User;
        Insert: Omit<User, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<User, 'id' | 'created_at' | 'updated_at'>>;
      };
      subjects: {
        Row: Subject;
        Insert: Omit<Subject, 'id' | 'created_at'>;
        Update: Partial<Omit<Subject, 'id' | 'created_at'>>;
      };
      classrooms: {
        Row: Classroom;
        Insert: Omit<Classroom, 'id' | 'created_at'>;
        Update: Partial<Omit<Classroom, 'id' | 'created_at'>>;
      };
      classroom_members: {
        Row: ClassroomMember;
        Insert: Omit<ClassroomMember, 'id' | 'joined_at'>;
        Update: Partial<Omit<ClassroomMember, 'id' | 'joined_at'>>;
      };
      modules: {
        Row: Module;
        Insert: Omit<Module, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Module, 'id' | 'created_at' | 'updated_at'>>;
      };
      materials: {
        Row: Material;
        Insert: Omit<Material, 'id' | 'created_at'>;
        Update: Partial<Omit<Material, 'id' | 'created_at'>>;
      };
      materials_progress: {
        Row: MaterialProgress;
        Insert: Omit<MaterialProgress, 'id' | 'completed_at'>;
        Update: Partial<Omit<MaterialProgress, 'id' | 'completed_at'>>;
      };
      assessments: {
        Row: Assessment;
        Insert: Omit<Assessment, 'id' | 'created_at'>;
        Update: Partial<Omit<Assessment, 'id' | 'created_at'>>;
      };
      assessment_questions: {
        Row: AssessmentQuestion;
        Insert: Omit<AssessmentQuestion, 'id' | 'created_at'>;
        Update: Partial<Omit<AssessmentQuestion, 'id' | 'created_at'>>;
      };
      rubric_criteria: {
        Row: RubricCriterion;
        Insert: Omit<RubricCriterion, 'id' | 'created_at'>;
        Update: Partial<Omit<RubricCriterion, 'id' | 'created_at'>>;
      };
      submissions: {
        Row: Submission;
        Insert: Omit<Submission, 'id' | 'submitted_at'>;
        Update: Partial<Omit<Submission, 'id' | 'submitted_at'>>;
      };
      student_answers: {
        Row: StudentAnswer;
        Insert: Omit<StudentAnswer, 'id' | 'created_at'>;
        Update: Partial<Omit<StudentAnswer, 'id' | 'created_at'>>;
      };
      announcements: {
        Row: Announcement;
        Insert: Omit<Announcement, 'id' | 'created_at'>;
        Update: Partial<Omit<Announcement, 'id' | 'created_at'>>;
      };
      calendar_events: {
        Row: CalendarEvent;
        Insert: Omit<CalendarEvent, 'id' | 'created_at'>;
        Update: Partial<Omit<CalendarEvent, 'id' | 'created_at'>>;
      };
      schedules: {
        Row: Schedule;
        Insert: Omit<Schedule, 'id' | 'created_at'>;
        Update: Partial<Omit<Schedule, 'id' | 'created_at'>>;
      };
      notifications: {
        Row: Notification;
        Insert: Omit<Notification, 'id' | 'created_at'>;
        Update: Partial<Omit<Notification, 'id' | 'created_at'>>;
      };
      activity_logs: {
        Row: ActivityLog;
        Insert: Omit<ActivityLog, 'id' | 'created_at'>;
        Update: Partial<Omit<ActivityLog, 'id' | 'created_at'>>;
      };
    };
  };
}
