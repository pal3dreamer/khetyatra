import React from "react";
import { Redirect, Slot } from "expo-router";
import { GUEST_MODE } from "@/core/guest-mode";

export default function AuthLayout() {
  return GUEST_MODE ? <Redirect href="/" /> : <Slot />;
}
