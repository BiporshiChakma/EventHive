export interface SignupData {
  name: string;
  email: string;
  password: string;
  role: "attendee" | "organizer";
}

export interface LoginInput {
  email: string;
  password: string;
}

