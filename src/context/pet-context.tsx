
"use client";

import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from "react";
import type { Pet, CareLocation } from "@/lib/types";
import { useAuth } from "@/hooks/use-auth";
import { getPetsForUser, getCareLocationsForUser } from "@/lib/data";
import { Loader2 } from "lucide-react";

interface PetContextType {
  pets: Pet[];
  careLocations: CareLocation[];
  isLoading: boolean;
  fetchData: () => Promise<void>;
  setPets: React.Dispatch<React.SetStateAction<Pet[]>>;
  setCareLocations: React.Dispatch<React.SetStateAction<CareLocation[]>>;
}

const PetContext = createContext<PetContextType | undefined>(undefined);

export function PetProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [careLocations, setCareLocations] = useState<CareLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true); // Start as true

  const fetchData = useCallback(async () => {
    if (!user) {
      setPets([]);
      setCareLocations([]);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true); // Set loading before fetching
    try {
      const [userPets, userCareLocations] = await Promise.all([
        getPetsForUser(user.uid),
        getCareLocationsForUser(user.uid),
      ]);
      setPets(userPets);
      setCareLocations(userCareLocations);
    } catch (error) {
      console.error("Falha ao buscar dados do Firebase.", error);
      setPets([]);
      setCareLocations([]);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    // Only fetch data if auth is complete and we have a user
    if (!authLoading && user) {
      fetchData();
    } else if (!authLoading && !user) {
      // If auth is done and there's no user, we are not loading data.
      setIsLoading(false);
    }
  }, [authLoading, user, fetchData]);
  
  // This is the critical hydration fix:
  // Render a loading screen if auth is in progress OR if pet data is being fetched.
  // This ensures the server and client initial render are identical (the loader).
  if (authLoading || isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <PetContext.Provider value={{ pets, careLocations, isLoading: false, fetchData, setPets, setCareLocations }}>
      {children}
    </PetContext.Provider>
  );
}

export const usePetContext = () => {
  const context = useContext(PetContext);
  if (context === undefined) {
    throw new Error("usePetContext must be used within a PetProvider");
  }
  return context;
};
