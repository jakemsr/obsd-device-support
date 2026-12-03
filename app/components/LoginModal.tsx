"use client";

import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, LoadingSpinner } from "./Button"


enum SignInMode {
  none = "",
  GitHub = "GitHub",
  email = "email",
  signUp = "sign up",
  passwordReset = "password reset",
}

interface SignInButtonProps {
  mode: SignInMode;
  handleClick: (mode: SignInMode) => void;
  authenticating: SignInMode;
}

const SignInButton = ({ mode, handleClick, authenticating }: SignInButtonProps) => {

  let buttonText = `Sign In with ${mode}`;
  if (mode === SignInMode.signUp) {
    buttonText = "Sign Up";
  } else if (mode === SignInMode.passwordReset) {
    buttonText = "Request Reset";
  }

  return (
    <Button onClick={() => handleClick(mode)} disabled={authenticating !== SignInMode.none}>
      {authenticating === mode && <LoadingSpinner />}
      {buttonText}
    </Button>
  )
}

interface LoginModalProps {
  onModalClose: () => void;
}

const LoginModal = ({ onModalClose }: LoginModalProps) => {

  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signMode, setSignMode] = useState<SignInMode>(SignInMode.email);
  const [authenticating, setAuthenticating] = useState<SignInMode>(SignInMode.none);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (message) headingRef.current?.focus();
  }, [message]);

  const handleClick = async (mode: SignInMode) => {
    setError(null);
    setAuthenticating(mode);
    let error;
    switch (mode) {
      case SignInMode.GitHub:
        ({ error } = await authClient.signIn.social({
          provider: "github",
          callbackURL: window.location.origin + "/dashboard",
        }));
        break;
      case SignInMode.email:
        if (!email || !password) {
          error = new Error("Email and password are required");
          break;
        }
        ({ error } = await authClient.signIn.email({
          email: email || "",
          password: password || "",
          callbackURL: window.location.origin + "/dashboard",
        }));
        break;
      case SignInMode.signUp:
        if (!firstName || !lastName || !email || !password) {
          error = new Error("All fields are required for sign up");
          break;
        }
        ({ error } = await authClient.signUp.email({
          name: `${firstName || ""} ${lastName || ""}`,
          firstName: firstName || "",
          lastName: lastName || "",
          email: email || "",
          password: password || "",
          callbackURL: window.location.origin + "/dashboard",
        }));
        break;
      case SignInMode.passwordReset:
        if (!email) {
          error = new Error("Email is required for password reset");
          break;
        }
        const resetURL = window.location.origin + "/reset-password";
        ({ error } = await authClient.requestPasswordReset({
          email,
          redirectTo: resetURL,
        }));
        break;
      default:
        throw new Error(`Unsupported sign in mode: ${mode}`);
    }
    if (error) {
      setError(error.message || null);
    } else {
      setFirstName("");
      setLastName("");
      setEmail("");
      setPassword("");
      switch (mode) {
        case SignInMode.passwordReset:
          setMessage("Password reset email sent! Please check your inbox.");
          setSignMode(mode);
          break;
        case SignInMode.signUp:
          setMessage("Sign up successful! Please check your email to verify your account.");
          setSignMode(mode);
          break;
        default:
          setSignMode(SignInMode.email);
          dialogRef.current?.close();
          break;
      }
    }
    setAuthenticating(SignInMode.none);
  }


  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="login-title"
      onClose={onModalClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto max-h-[calc(100%-2rem)] w-96 max-w-[calc(100%-2rem)] overflow-auto rounded-lg border bg-background text-foreground backdrop:bg-black/75"
    >
      <div className="flex flex-col items-center">
        <div className="flex w-full flex-wrap items-center justify-between gap-2 p-3">
          <h2 id="login-title" ref={headingRef} tabIndex={-1} className="text-lg font-bold">
            {signMode === SignInMode.signUp ? "Sign Up" : signMode === SignInMode.passwordReset ? "Password Reset" : "Login"}
          </h2>
          <Button onClick={() => dialogRef.current?.close()}>Close</Button>
        </div>
        {message ? (
          <p className="px-4 pb-3 text-center">{message}</p>
        ) : (
          <>
            {error && <p role="alert" className="px-4 text-error">{error}</p>}

            {signMode !== SignInMode.signUp && (
              <>
                <div className="mt-2">
                  <SignInButton
                    mode={SignInMode.GitHub}
                    handleClick={handleClick}
                    authenticating={authenticating}
                  />
                </div>
                <div className="flex items-center mt-2 px-4 w-full">
                  <div className="grow border-t border-gray-300"></div>
                  <span className="shrink mx-2">OR</span>
                  <div className="grow border-t border-gray-300"></div>
                </div>
              </>
            )}
            <div className="my-2 grid grid-cols-4 px-4 w-full gap-2 items-center">
              {signMode === SignInMode.signUp && (
                <>
                  <label htmlFor="login-firstName" className="col-span-1">First Name</label>
                  <div className="col-span-3">
                    <input
                      type="text"
                      id="login-firstName"
                      name="firstName"
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="mt-1 w-full rounded-md border-2 p-1"
                    />
                  </div>
                  <label htmlFor="login-lastName" className="col-span-1">Last Name</label>
                  <div className="col-span-3">
                    <input
                      type="text"
                      id="login-lastName"
                      name="lastName"
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="mt-1 w-full rounded-md border-2 p-1"
                    />
                  </div>
                </>
              )}
              <label htmlFor="login-email" className="col-span-1">Email</label>
              <div className="col-span-3">
                <input
                  type="email"
                  id="login-email"
                  name="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-md border-2 p-1"
                />
              </div>
              <label htmlFor="login-password" className="col-span-1">Password</label>
              <div className="col-span-3">
                <input
                  type="password"
                  id="login-password"
                  name="password"
                  autoComplete={signMode === SignInMode.signUp ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border-2 p-1"
                />
              </div>
            </div>
            <SignInButton
              mode={signMode}
              handleClick={handleClick}
              authenticating={authenticating}
            />
            <div className="mt-2">
              <button type="button" onClick={() => { setError(null); setSignMode(signMode === SignInMode.signUp ? SignInMode.email : SignInMode.signUp); }} className="min-h-6 text-link underline">
                {signMode === SignInMode.signUp ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
              </button>
            </div>
            <div className="my-2">
              Forgot Password?
              <SignInButton
                mode={SignInMode.passwordReset}
                handleClick={handleClick}
                authenticating={authenticating}
              />
            </div>
          </>
        )}
      </div>
    </dialog>
  );
};

export default LoginModal;
