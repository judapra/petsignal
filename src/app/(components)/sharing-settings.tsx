
"use client";

import type {Pet, UserProfile} from "@/lib/types";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar";
import {Trash2, Send, Loader2, UserPlus, Crown, Info} from "lucide-react";
import {useAuth} from "@/hooks/use-auth";
import {useToast} from "@/hooks/use-toast";
import {usePetContext} from "@/context/pet-context";
import {useState, useEffect} from "react";
import {getUsersById} from "@/lib/data";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {getFunctions, httpsCallable} from "firebase/functions";
import {app} from "@/lib/firebase";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Define the expected result type from the callable function
type CallableResult = {
  success: boolean;
  message?: string;
};

export default function SharingSettings({pet}: { pet: Pet }) {
  const {user} = useAuth();
  const {toast} = useToast();
  const {fetchData} = usePetContext();

  const [emailToShare, setEmailToShare] = useState("");
  const [sharedUsers, setSharedUsers] = useState<UserProfile[]>([]);
  const [owner, setOwner] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSharing, setIsSharing] = useState(false);
  const [isRemoving, setIsRemoving] = useState<string | null>(null);

  const isOwner = user?.uid === pet.ownerId;

  useEffect(() => {
    const fetchUsers = async () => {
      setIsLoading(true);

      const userIds = [pet.ownerId, ...(pet.sharedWith || [])].filter((id) => id);
      if (userIds.length > 0) {
        try {
          const users = await getUsersById(userIds);
          const ownerProfile = users.find((u) => u.uid === pet.ownerId) || null;
          const sharedProfiles = users.filter((u) => u.uid && pet.sharedWith.includes(u.uid));

          setOwner(ownerProfile);
          setSharedUsers(sharedProfiles);
        } catch (error) {
          console.error("Failed to fetch users:", error);
          toast({
            variant: "destructive",
            title: "Erro ao carregar usuários",
            description: "Não foi possível buscar os dados dos usuários compartilhados."
          });
          setOwner(null);
          setSharedUsers([]);
        }
      } else {
        setOwner(null);
        setSharedUsers([]);
      }
      setIsLoading(false);
    };

    if (pet.ownerId || pet.sharedWith?.length > 0) {
      fetchUsers();
    } else {
      setIsLoading(false);
    }
  }, [pet.ownerId, pet.sharedWith, toast]);


  const handleShare = async () => {
    if (!emailToShare) {
      toast({
        variant: "destructive",
        title: "E-mail inválido",
        description: "Por favor, insira um e-mail para compartilhar."
      });
      return;
    }
    if (!isOwner) {
      toast({
        variant: "destructive",
        title: "Ação não permitida",
        description: "Apenas o proprietário do pet pode compartilhar o perfil."
      });
      return;
    }

    setIsSharing(true);
    try {
      const functions = getFunctions(app, "southamerica-east1");
      const sharePetFunction = httpsCallable< { petId: string; targetUserEmail: string }, CallableResult>(functions, "sharePetProfile");

      const result = await sharePetFunction({
        petId: pet.id,
        targetUserEmail: emailToShare,
      });

      if (result.data.success) {
        toast({
          title: "Perfil Compartilhado!",
          description: `O perfil de ${pet.name} foi compartilhado com ${emailToShare}.`
        });
        setEmailToShare("");
        await fetchData();
      } else {
        throw new Error(result.data.message || "Erro desconhecido ao compartilhar.");
      }
    } catch (error) {
      const firebaseError = error as { code?: string; message: string };
      console.error("Function call error:", firebaseError);
      toast({variant: "destructive", title: "Erro ao Compartilhar", description: firebaseError.message});
    } finally {
      setIsSharing(false);
    }
  };

  const handleRemoveShare = async (userIdToRemove: string) => {
    if (!isOwner) {
      toast({
        variant: "destructive",
        title: "Ação não permitida",
        description: "Apenas o proprietário do pet pode remover o compartilhamento."
      });
      return;
    }
    setIsRemoving(userIdToRemove);
    try {
      const functions = getFunctions(app, "southamerica-east1");
      const unsharePetFunction = httpsCallable<{ petId: string; userIdToUnshare: string }, CallableResult>(functions, "unsharePetProfile");
      const result = await unsharePetFunction({petId: pet.id, userIdToUnshare: userIdToRemove});

      if (result.data.success) {
        toast({title: "Acesso Removido!", description: "O usuário não tem mais acesso a este perfil."});
        await fetchData();
      } else {
        throw new Error(result.data.message || "Erro desconhecido ao remover compartilhamento.");
      }
    } catch (error) {
      const firebaseError = error as { code?: string; message: string };
      toast({variant: "destructive", title: "Erro ao Remover", description: firebaseError.message});
    } finally {
      setIsRemoving(null);
    }
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>Compartilhar Perfil</CardTitle>
        <CardDescription>
          Convide outros usuários (como veterinários ou familiares) para visualizar e editar o perfil de {pet.name}.
          Eles precisarão ter uma conta no PetSignal.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <Alert variant="default" className="bg-secondary">
          <Info className="h-4 w-4" />
          <AlertDescription>
            A lista de <strong>Locais de Cuidado</strong> (clínicas e pet shops) é pessoal e não é compartilhada. Cada usuário deve cadastrar seus próprios locais.
          </AlertDescription>
        </Alert>

        {isOwner && (
          <div className="p-4 border rounded-lg space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2"><UserPlus /> Convidar novo usuário</h3>
            <div className="space-y-2">
              <Label htmlFor="share-email">E-mail do usuário</Label>
              <div className="flex gap-2">
                <Input
                  id="share-email"
                  type="email"
                  placeholder="email@exemplo.com"
                  value={emailToShare}
                  onChange={(e) => setEmailToShare(e.target.value)}
                  disabled={isSharing}
                />
                <Button onClick={handleShare} disabled={isSharing}>
                  {isSharing ? <Loader2 className="animate-spin" /> : <Send />}
                  <span className="hidden sm:inline ml-2">Compartilhar</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        <div>
          <h3 className="font-semibold text-lg mb-4">Usuários com Acesso</h3>
          {isLoading ? (
            <div className="flex justify-center items-center h-24">
              <Loader2 className="animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-3">
              {/* Owner */}
              {owner && (
                <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={owner.photoURL || undefined} alt={owner.displayName || "Proprietário"} />
                      <AvatarFallback>{owner.displayName?.charAt(0) || "P"}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{owner.displayName || "Proprietário"}</p>
                      <p className="text-sm text-muted-foreground">{owner.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-amber-600">
                    <Crown className="h-5 w-5" />
                    <span className="text-sm font-medium">Proprietário</span>
                  </div>
                </div>
              )}
              {/* Shared Users */}
              {sharedUsers.map((sharedUser) => (
                <div key={sharedUser.uid} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={sharedUser.photoURL || undefined} alt={sharedUser.displayName || "Usuário"} />
                      <AvatarFallback>{sharedUser.displayName?.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{sharedUser.displayName || "Usuário"}</p>
                      <p className="text-sm text-muted-foreground">{sharedUser.email}</p>
                    </div>
                  </div>
                  {isOwner && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:bg-destructive/10"
                          disabled={isRemoving === sharedUser.uid}
                        >
                          {isRemoving === sharedUser.uid ? <Loader2 className="animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remover Acesso?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Tem certeza que deseja remover o acesso de {sharedUser.email} ao perfil de {pet.name}?
                            Esta ação não pode ser desfeita.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleRemoveShare(sharedUser.uid)}
                            className="bg-destructive hover:bg-destructive/90">
                                    Remover
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              ))}
              {sharedUsers.length === 0 && !owner && !isLoading && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Ocorreu um erro ao carregar os usuários.
                </p>
              )}
              {sharedUsers.length === 0 && owner && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  O perfil de {pet.name} ainda não foi compartilhado.
                </p>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

    