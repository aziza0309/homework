export type PaymentMethod = 'cash' | 'card' | 'transfer';
export type ChildStatus = 'active' | 'paused' | 'graduated';
export type AttendanceStatus = 'present' | 'absent' | 'sick' | 'vacation';
export type MealType = 'breakfast' | 'snack' | 'lunch' | 'afternoon' | 'dinner';
export type InventoryCondition = 'excellent' | 'good' | 'needs_repair' | 'write_off';

export interface Group {
  id: number;
  name: string;
  ageRange: string;
  capacity: number;
  monthlyFee: number;
  room: string;
  teacherId: number | null;
  teacherName?: string | null;
  color: string;
  description: string;
  childrenCount?: number;
}

export interface Child {
  id: number;
  fullName: string;
  birthDate: string;
  gender: 'boy' | 'girl';
  groupId: number | null;
  groupName?: string | null;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  parentTelegram: string;
  address: string;
  allergies: string;
  medicalNotes: string;
  monthlyFee: number;
  tuitionBilled: number;
  totalPaid: number;
  debt: number;
  status: ChildStatus;
  enrolledAt: string;
  avatarColor: string;
}

export interface StaffMember {
  id: number;
  fullName: string;
  role: string;
  department: 'pedagogy' | 'specialists' | 'administration' | 'kitchen';
  phone: string;
  email: string;
  experienceYears: number;
  education: string;
  bio: string;
  salary: number;
  groupId: number | null;
  groupName?: string | null;
  showOnLanding: boolean;
  photoUrl: string;
  status: 'active' | 'vacation';
  hiredAt: string;
}

export interface Payment {
  id: number;
  childId: number;
  childName?: string;
  groupName?: string;
  amount: number;
  method: PaymentMethod;
  category: 'tuition' | 'extra' | 'deposit';
  billingMonth: string;
  paidAt: string;
  comment: string;
}

export interface Expense {
  id: number;
  title: string;
  category: 'food' | 'salary' | 'rent' | 'utilities' | 'supplies' | 'equipment' | 'other';
  amount: number;
  method: PaymentMethod;
  spentAt: string;
  responsible: string;
  comment: string;
}

export interface InventoryItem {
  id: number;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  condition: InventoryCondition;
  location: string;
  responsible: string;
  unitPrice: number;
  lastAuditDate: string;
}

export interface MenuItem {
  id: number;
  dayOfWeek: number; // 1 = Пн .. 5 = Пт
  mealType: MealType;
  dishName: string;
  description: string;
  calories: number;
  allergens: string;
}

export interface Activity {
  id: number;
  title: string;
  category: 'language' | 'creative' | 'sport' | 'logic' | 'music' | 'speech';
  groupId: number | null;
  groupName?: string | null;
  teacherId: number | null;
  teacherName?: string | null;
  dayOfWeek: number; // 1..5
  startTime: string;
  endTime: string;
  room: string;
}

export interface AttendanceRecord {
  id?: number;
  childId: number;
  childName?: string;
  groupId?: number | null;
  groupName?: string | null;
  date: string;
  status: AttendanceStatus;
  note: string;
}

export interface CashboxTransaction {
  id: number;
  type: 'income' | 'expense' | 'transfer';
  account: PaymentMethod;
  amount: number;
  description: string;
  referenceType: string | null;
  referenceId: number | null;
  createdAt: string;
}

export interface CashboxSummary {
  totalBalance: number;
  balances: {
    cash: number;
    card: number;
    transfer: number;
  };
  todayIncome: number;
  todayExpense: number;
  transactions: CashboxTransaction[];
}

export interface EnrollmentLead {
  id: number;
  parentName: string;
  phone: string;
  childName: string;
  childAge: string;
  preferredGroup: string;
  message: string;
  status: 'new' | 'contacted' | 'enrolled';
  createdAt: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  category: string;
  imageUrl: string;
  caption: string;
}

export interface TelegramConfig {
  botUsername: string;
  hasBotToken: boolean;
  defaultChatId: string;
  isEnabled: boolean;
  notifyNewLead: boolean;
  notifyPayment: boolean;
  notifyDebtReminder: boolean;
  notifyDailyReport: boolean;
}

export interface TelegramLog {
  id: number;
  direction: 'outgoing' | 'incoming';
  chatId: string;
  recipient: string;
  message: string;
  status: 'delivered' | 'simulated' | 'failed';
  createdAt: string;
}

export interface DashboardData {
  kpis: {
    activeChildren: number;
    totalCapacity: number;
    groupsCount: number;
    staffCount: number;
    presentToday: number;
    attendanceMarkedToday: number;
    monthlyRevenue: number;
    monthlyExpenses: number;
    totalDebt: number;
    debtorsCount: number;
    cashboxTotal: number;
    newLeadsCount: number;
  };
  recentPayments: Payment[];
  recentLeads: EnrollmentLead[];
  todayMenu: MenuItem[];
  todayActivities: Activity[];
  groupOccupancy: Array<{
    id: number;
    name: string;
    color: string;
    capacity: number;
    enrolled: number;
  }>;
}

export interface AnalyticsData {
  monthlyFinance: Array<{
    month: string;
    label: string;
    revenue: number;
    expenses: number;
    profit: number;
  }>;
  expenseByCategory: Array<{
    category: string;
    label: string;
    amount: number;
  }>;
  paymentByMethod: Array<{
    method: string;
    label: string;
    amount: number;
  }>;
  attendanceTrend: Array<{
    date: string;
    present: number;
    absent: number;
    sick: number;
  }>;
}
