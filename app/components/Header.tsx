"use client";

import { useState } from "react";
import NavDropDown from "./NavDropDown";
import { authClient } from "@/lib/auth-client";
import LoginModal from "./LoginModal";
import { SignOut } from "./SignOutButton";
import { Button, LoadingSpinner } from "./Button";


export default function Header() {

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const onModalClose = () => {
    setIsLoginModalOpen(false);
  }

  const {
    data: session,
    isPending,
  } = authClient.useSession();

  return (
    <header className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-4 py-4 text-sm sm:px-8 sm:text-base">
      <div className="flex items-center justify-start">
        <NavDropDown />
      </div>
      <div className="flex justify-center text-center wrap-anywhere">
        <span>OpenBSD Device Support Database</span>
      </div>
      <div className="flex items-center justify-end">
        {session ? (
          <SignOut />
        ) : (
          <>
            <Button onClick={() => setIsLoginModalOpen(true)} disabled={isPending}>
              {isPending && <LoadingSpinner />}
              Login
            </Button>
            {isLoginModalOpen && <LoginModal onModalClose={onModalClose} />}
          </>
        )}
      </div>
    </header>
  );
}
