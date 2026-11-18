"use server";

type ContactFormData = {
  fullName: string;
  specialty: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  preferredDate?: string;
  preferredTime?: string;
};

export async function submitContactForm(
  formData: ContactFormData,
): Promise<{ success: boolean; error?: string; message: string }> {
  // Server-side validation
  const errors: Record<string, string> = {};

  if (!formData.fullName || !formData.fullName.trim()) {
    errors.fullName = "Full name is required";
  }

  if (!formData.specialty || !formData.specialty.trim()) {
    errors.specialty = "Medical specialty is required";
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!formData.email || !emailRegex.test(formData.email.trim())) {
    errors.email = "Please enter a valid email address";
  }

  if (!formData.phone || !formData.phone.trim()) {
    errors.phone = "Phone number is required";
  }

  if (!formData.service || !formData.service.trim()) {
    errors.service = "Service required is required";
  }

  if (!formData.message || formData.message.trim().length < 10) {
    errors.message = "Please provide more details about your requirement";
  }

  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      error: Object.values(errors)[0],
      message: "Validation failed",
    };
  }

  // Check if a backend submission endpoint is configured
  const submissionEndpoint = process.env.CONTACT_FORM_ENDPOINT;
  if (!submissionEndpoint) {
    // No backend integration configured - be honest about this
    return {
      success: false,
      error: undefined,
      message:
        "Enquiry submission is not yet connected to a backend service. Please use the contact methods above to reach us directly.",
    };
  }

  try {
    const response = await fetch(submissionEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (!response.ok) {
      throw new Error("Submission failed");
    }

    return {
      success: true,
      message: "Your enquiry has been submitted. We will get back to you shortly.",
    };
  } catch {
    return {
      success: false,
      error: "Unable to submit at this time. Please try again or contact us directly.",
      message: "Submission failed",
    };
  }
}