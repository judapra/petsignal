
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Separator} from "@/components/ui/separator";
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
import {useAuth} from "@/hooks/use-auth";
import {useState} from "react";
import {updateProfile} from "firebase/auth";
import {useToast} from "@/hooks/use-toast";
import {uploadProfilePhoto} from "@/lib/data";
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar";
import {Loader2, UploadCloud} from "lucide-react";
import NotificationSettings from "./(components)/notification-settings";


export default function SettingsPage() {
  const {user, reloadUser} = useAuth();
  const {toast} = useToast();

  // State for profile changes
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // State for photo changes
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isSavingPhoto, setIsSavingPhoto] = useState(false);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileSave = async () => {
    if (!user) return;
    setIsSavingProfile(true);
    try {
      await updateProfile(user, {displayName});
      await reloadUser();
      toast({title: "Perfil atualizado com sucesso!"});
    } catch (error) {
      toast({variant: "destructive", title: "Erro ao atualizar perfil", description: error instanceof Error ? error.message : "Ocorreu um erro."});
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePhotoSave = async () => {
    if (!user || !photoFile) return;
    setIsSavingPhoto(true);
    try {
      const photoURL = await uploadProfilePhoto(photoFile, user.uid);
      await updateProfile(user, {photoURL});
      await reloadUser(); // Recarrega os dados do usuário para atualizar a UI
      toast({title: "Foto de perfil atualizada!"});
      setPhotoFile(null);
      setPhotoPreview(null);
    } catch (error) {
      toast({variant: "destructive", title: "Erro ao salvar foto", description: error instanceof Error ? error.message : "Ocorreu um erro."});
    } finally {
      setIsSavingPhoto(false);
    }
  };

  const currentPhoto = photoPreview || user?.photoURL;

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold font-headline mb-6">Configurações</h1>
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Foto de Perfil</CardTitle>
          <CardDescription>
            Atualize sua foto de perfil.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-24 w-24">
              <AvatarImage src={currentPhoto || undefined} alt={user?.displayName || "Usuário"} />
              <AvatarFallback>{user?.displayName?.charAt(0) || "U"}</AvatarFallback>
            </Avatar>
            <div className="w-full">
              <Label
                htmlFor="picture-upload-profile"
                className="w-full flex flex-col items-center justify-center p-4 border-2 border-dashed
                  rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
              >
                <UploadCloud className="h-6 w-6 mb-2" />
                <span className="text-sm text-center">Clique para enviar ou arraste a foto</span>
                {photoFile && <span className="text-xs text-primary mt-1">{photoFile.name}</span>}
              </Label>
              <Input
                id="picture-upload-profile"
                type="file"
                onChange={handlePhotoChange}
                accept="image/*"
                className="sr-only"
                disabled={isSavingPhoto}/>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handlePhotoSave} disabled={!photoFile || isSavingPhoto}>
            {isSavingPhoto && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar Foto
          </Button>
        </CardFooter>
      </Card>


      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
          <CardDescription>
            Atualize suas informações pessoais.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={isSavingProfile}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" defaultValue={user?.email || ""} disabled />
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleProfileSave} disabled={isSavingProfile}>
            {isSavingProfile && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
             Salvar Alterações
          </Button>
        </CardFooter>
      </Card>

      <NotificationSettings />

      <Separator className="my-8" />

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Zona de Perigo</CardTitle>
          <CardDescription>
            Estas ações são permanentes e não podem ser desfeitas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">Excluir Conta</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Você tem certeza absoluta?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação não pode ser desfeita. Isso excluirá permanentemente sua
                  conta e removerá seus dados de nossos servidores.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive hover:bg-destructive/90">
                  Sim, excluir minha conta
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}

    