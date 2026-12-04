const checkStrength = (pass: string) => {
  const requirements = [
    { regex: /.{8,}/, text: "At least 8 characters" },
    { regex: /[0-9]/, text: "At least 1 number" },
    { regex: /[a-z]/, text: "At least 1 lowercase letter" },
    { regex: /[A-Z]/, text: "At least 1 uppercase letter" },
    { regex: /[^A-Za-z0-9]/, text: "At least 1 special character" },
  ];

  return requirements.map((req) => ({
    met: req.regex.test(pass),
    text: req.text,
  }));
};

const getStrengthColor = (score: number) => {
  if (score === 0) return "bg-gray-200";
  if (score <= 2) return "bg-red-500";
  if (score <= 4) return "bg-amber-500";
  return "bg-emerald-500";
};
const getStrengthText = (score: number) => {
  if (score === 0) return "Enter a password";
  if (score <= 2) return "Weak password";
  if (score <= 4) return "Medium password";
  return "Strong password";
};

export { checkStrength, getStrengthColor, getStrengthText };
