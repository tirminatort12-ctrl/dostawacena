import { SignIn, SignUp } from "@clerk/react";

const Wrap = ({ children }) => <div className="flex min-h-[70vh] items-center justify-center py-6">{children}</div>;

export const SignInPage = () => (
  <Wrap><SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp /></Wrap>
);

export const SignUpPage = () => (
  <Wrap><SignUp routing="path" path="/sign-up" signInUrl="/sign-in" /></Wrap>
);
