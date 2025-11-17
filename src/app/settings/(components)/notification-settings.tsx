
"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { app, db } from "@/lib/firebase";
import { useAuth } from "@/hooks/use-auth";
import { doc, updateDoc, arrayUnion, getDoc } from "firebase/firestore";
import { Loader2 } from "lucide-react";

// Chave VAPID do seu projeto Firebase (é segura para estar no frontend)
const VAPID_KEY = "BFL3_21kZlFmN9zCq3g_hDy0c-S4pC6qT4qQxXp1bY2gR9zXj9cW8W4wH8cZ7zF3jZ5jY6lQ8nKjW0s";

export default function NotificationSettings() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [isNotificationEnabled, setIsNotificationEnabled] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Função para verificar o estado atual da permissão e do token
    const checkCurrentToken = async () => {
        if (!user || !("serviceWorker" in navigator)) {
            setIsLoading(false);
            return;
        }
        try {
            const registration = await navigator.serviceWorker.ready;
            const messaging = getMessaging(app);
            const fcmToken = await getToken(messaging, {
                vapidKey: VAPID_KEY,
                serviceWorkerRegistration: registration,
            });

            if (fcmToken) {
                const userRef = doc(db, "users", user.uid);
                const userSnap = await getDoc(userRef);
                const userData = userSnap.data();
                if (userData?.fcmTokens?.includes(fcmToken)) {
                    setIsNotificationEnabled(true);
                } else {
                    setIsNotificationEnabled(false);
                }
            } else {
                setIsNotificationEnabled(false);
            }
        } catch (error) {
            console.error("Erro ao verificar token existente:", error);
            setIsNotificationEnabled(false);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        checkCurrentToken();
        // Configura o listener para mensagens em primeiro plano
        const messaging = getMessaging(app);
        const unsubscribe = onMessage(messaging, (payload) => {
            console.log("Mensagem recebida em primeiro plano: ", payload);
            toast({
                title: payload.notification?.title || "Nova Notificação",
                description: payload.notification?.body,
            });
        });
        return () => unsubscribe();
    }, [user, toast]);

    const handleToggleNotifications = async (enabled: boolean) => {
        if (!user) return;

        setIsLoading(true);

        try {
            if (enabled) {
                // Habilitar notificações
                const permission = await Notification.requestPermission();
                if (permission !== "granted") {
                    toast({ variant: "destructive", title: "Permissão negada" });
                    setIsLoading(false);
                    return;
                }

                console.log("Permissão concedida. Obtendo Service Worker...");
                const registration = await navigator.serviceWorker.ready;
                console.log("Service Worker pronto. Obtendo token...");

                const messaging = getMessaging(app);
                const fcmToken = await getToken(messaging, {
                    vapidKey: VAPID_KEY,
                    serviceWorkerRegistration: registration,
                });

                if (fcmToken) {
                    console.log("Token FCM obtido:", fcmToken);
                    const userRef = doc(db, "users", user.uid);
                    await updateDoc(userRef, { fcmTokens: arrayUnion(fcmToken) });
                    setIsNotificationEnabled(true);
                    toast({ title: "Notificações ativadas!" });
                } else {
                    throw new Error("Não foi possível obter o token de notificação.");
                }
            } else {
                // Desabilitar notificações (requer saber qual token remover)
                // Vamos simplificar e pedir para o usuário revogar a permissão no navegador por enquanto
                toast({ title: "Para desativar", description: "Por favor, revogue a permissão de notificações nas configurações do seu navegador para este site." });
                setIsNotificationEnabled(false); // Apenas atualiza a UI
            }
        } catch (error) {
            console.error("Erro ao alternar notificações:", error);
            toast({ variant: "destructive", title: "Erro", description: "Não foi possível alterar o estado das notificações." });
            setIsNotificationEnabled(false);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="mb-8">
            <CardHeader>
                <CardTitle>Notificações</CardTitle>
                <CardDescription>
                    Gerencie o recebimento de lembretes sobre vacinas, consultas e outros eventos importantes.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center space-x-2">
                    {isLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                        <Switch
                            id="notifications-switch"
                            checked={isNotificationEnabled}
                            onCheckedChange={handleToggleNotifications}
                        />
                    )}
                    <Label htmlFor="notifications-switch">
                        {isNotificationEnabled ? "Notificações ativadas" : "Receber notificações no navegador"}
                    </Label>
                </div>
            </CardContent>
        </Card>
    );
}
