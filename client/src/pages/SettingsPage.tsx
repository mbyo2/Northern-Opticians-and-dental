import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { User, Lock, Bell, Shield, Globe } from "lucide-react";

const profileSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    username: z.string().min(3, "Username must be at least 3 characters"),
});

const passwordSchema = z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(6, "New password must be at least 6 characters"),
    confirmPassword: z.string()
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
});

export default function SettingsPage() {
    const { user } = useAuth();
    const { toast } = useToast();

    const profileForm = useForm({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            name: user?.name || "",
            username: user?.username || "",
        },
    });

    const passwordForm = useForm({
        resolver: zodResolver(passwordSchema),
        defaultValues: {
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        },
    });

    const onProfileSubmit = (data: any) => {
        toast({ title: "Profile Updated", description: "Your profile changes have been saved." });
    };

    const onPasswordSubmit = (data: any) => {
        toast({ title: "Password Changed", description: "Your password has been updated successfully." });
        passwordForm.reset();
    };

    return (
        <div className="p-8 max-w-4xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
                <p className="text-slate-500">Manage your account preferences and system settings</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-4">
                    <nav className="space-y-1">
                        <Button variant="ghost" className="w-full justify-start bg-white shadow-sm text-primary font-semibold">
                            <User className="w-4 h-4 mr-2" /> Profile
                        </Button>
                        <Button variant="ghost" className="w-full justify-start text-slate-600 hover:bg-white hover:shadow-sm">
                            <Lock className="w-4 h-4 mr-2" /> Security
                        </Button>
                        <Button variant="ghost" className="w-full justify-start text-slate-600 hover:bg-white hover:shadow-sm">
                            <Bell className="w-4 h-4 mr-2" /> Notifications
                        </Button>
                        <Button variant="ghost" className="w-full justify-start text-slate-600 hover:bg-white hover:shadow-sm">
                            <Globe className="w-4 h-4 mr-2" /> Preferences
                        </Button>
                    </nav>
                </div>

                <div className="md:col-span-2 space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Public Profile</CardTitle>
                            <CardDescription>Update your personal information</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form {...profileForm}>
                                <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
                                    <FormField
                                        control={profileForm.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Full Name</FormLabel>
                                                <FormControl><Input {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={profileForm.control}
                                        name="username"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Username</FormLabel>
                                                <FormControl><Input {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <div className="pt-2">
                                        <Button type="submit">Save Changes</Button>
                                    </div>
                                </form>
                            </Form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Change Password</CardTitle>
                            <CardDescription>Ensure your account is using a long, random password to stay secure</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form {...passwordForm}>
                                <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
                                    <FormField
                                        control={passwordForm.control}
                                        name="currentPassword"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Current Password</FormLabel>
                                                <FormControl><Input type="password" {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <div className="grid grid-cols-2 gap-4">
                                        <FormField
                                            control={passwordForm.control}
                                            name="newPassword"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>New Password</FormLabel>
                                                    <FormControl><Input type="password" {...field} /></FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={passwordForm.control}
                                            name="confirmPassword"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Confirm Password</FormLabel>
                                                    <FormControl><Input type="password" {...field} /></FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="pt-2">
                                        <Button type="submit">Update Password</Button>
                                    </div>
                                </form>
                            </Form>
                        </CardContent>
                    </Card>

                    {user?.role === 'super_admin' && (
                        <Card className="border-red-100 bg-red-50/30">
                            <CardHeader>
                                <CardTitle className="text-red-900 flex items-center gap-2">
                                    <Shield className="w-5 h-5" /> System Administration
                                </CardTitle>
                                <CardDescription>Critical system-wide settings</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-red-100 shadow-sm">
                                    <div>
                                        <p className="font-semibold text-slate-900">Maintenance Mode</p>
                                        <p className="text-sm text-slate-500">Disable public access to the application</p>
                                    </div>
                                    <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50">Enable</Button>
                                </div>
                                <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-red-100 shadow-sm">
                                    <div>
                                        <p className="font-semibold text-slate-900">Audit Log Retention</p>
                                        <p className="text-sm text-slate-500">Current: 90 days</p>
                                    </div>
                                    <Button variant="outline">Configure</Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
