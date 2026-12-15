export async function sendPasswordResetEmail(
  email: string,
  name: string,
  resetLink: string
) {
  console.log("Email:", email);
  console.log("Name:", name);
  console.log("Reset Link:", resetLink);

  return true;
}
