"use client";

import DashboardPage from "@/app/(components)/dashboard-page";
import { usePetContext } from "@/context/pet-context";
import { Loader2 } from "lucide-react";

export default function Home() {
  const { isLoading, pets } = usePetContext();

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto">
      <DashboardPage pets={pets} />
    </div>
  );
}
