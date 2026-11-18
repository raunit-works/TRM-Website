export type ContactMethod = {
  id: string;
  label: string;
  icon: string;
  value: string;
  href?: string | undefined;
  configured: boolean;
};

export type TrustIndicator = {
  id: string;
  label: string;
  description: string;
};

export type ContactField = {
  id: string;
  label: string;
  type: 'text' | 'select' | 'email' | 'tel' | 'textarea';
  required: boolean;
  placeholder: string;
  maxLength?: number;
};

export type ServiceOption = {
  label: string;
  value: string;
};

export type SpecialtyOption = {
  label: string;
  value: string;
};

export type ContactFormState = {
  success: boolean;
  error: string | null;
  submitting: boolean;
  fieldErrors: Record<string, string>;
};