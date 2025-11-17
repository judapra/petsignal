
"use client";

export const expenseCategories = [
  "Alimentação", "Veterinário", "Medicamentos", "Acessórios",
  "Banho e Tosa", "Convênio Médico", "Outros",
] as const;
export type ExpenseCategory = (typeof expenseCategories)[number];

export const species = ["Cachorro", "Gato", "Pássaro", "Réptil", "Roedor", "Peixe", "Outro"] as const;
export type Species = (typeof species)[number];

export type UserProfile = {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  fcmTokens?: string[];
};

export type AuditInfo = {
  createdAt?: string; // ISO 8601 string
  createdBy?: string; // User ID
  createdByName?: string; // User display name
  updatedAt?: string; // ISO 8601 string
  updatedBy?: string; // User ID
  updatedByName?: string; // User display name
};

export type Pet = AuditInfo & {
  id: string; // Firestore usa strings para IDs
  name: string;
  ownerId: string;
  sharedWith: string[];
  species: Species;
  breed: string;
  dateOfBirth: string;
  isDateOfBirthApproximate: boolean;
  weight: number;
  microchipStatus: "Sim" | "Não";
  microchipNumber?: string;
  neuteringStatus: "Castrado" | "Não Castrado";
  healthPlan: string;
  photoUrl: string;
  isDeceased: boolean;
  medicalHistory: MedicalRecord[];
  examinations: Examination[];
  weightHistory: WeightLog[];
  expenses: Expense[];
  speciesSpecific?: {
    anilha?: string; // Pássaro
    habitat?: string; // Réptil
    tipoAgua?: "Doce" | "Salgada"; // Peixe
  };
};

export type MedicalRecord = AuditInfo & {
  id: string; // Usaremos timestamp ou um gerador de ID
  type: "Vaccination" | "Medication" | "Consultation" | "BathAndGrooming";
  name: string;
  date: string;
  cost?: number; // Added cost to be stored before completion
  status?: "scheduled" | "completed" | "active" | "finished"; // New status field
  time?: string;
  isEmergency?: boolean;
  vetCRMV?: string;
  vaccinationProofUrl?: string;
  attachmentUrls?: string[];
  description?: string;
  location?: string;
  nextDueDate?: string;
  endDate?: string;
  isContinuous?: boolean;
};

export type Examination = AuditInfo & {
  id: string;
  name: string;
  date: string;
  time?: string;
  cost?: number;
  results?: string;
  fileUrl?: string;
  fileName?: string;
  consultationId?: string;
  originatingRecordId?: string;
};

export type WeightLog = AuditInfo & {
  date: string;
  weight: number;
};

export type Expense = AuditInfo & {
  id: string;
  item: string;
  cost: number;
  date: string;
  category: ExpenseCategory;
  originatingRecordId?: string; // Link to the medical record that created this expense
  isRecurring?: boolean;
};

export type CareLocation = AuditInfo & {
    id: string;
    ownerId: string;
    type: "Groomer" | "Vet" | "Other";
    name:string;
    address: string;
    lastVisit: string;
};

    