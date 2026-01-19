import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Eye, CheckCircle2, MapPin, Clock, Send, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertContactMessageSchema, Location } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function LandingPage() {
  const { toast } = useToast();
  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const contactMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/contact/submit", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Appointment Requested", description: "Your request has been sent to the department. We'll contact you shortly." });
      form.reset();
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to send request. Please try again." });
    }
  });

  const form = useForm({
    resolver: zodResolver(insertContactMessageSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "Appointment Request",
      message: "",
      department: "general",
      locationId: ""
    }
  });

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed w-full bg-white/80 backdrop-blur-md z-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white font-bold">
              N
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">Northern Opticians & Dental Services</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#services" className="hover:text-primary transition-colors">Services</a>
            <a href="#locations" className="hover:text-primary transition-colors">Locations</a>
            <a href="#contact" className="hover:text-primary transition-colors">Contact</a>
          </div>
          <Link href="/auth">
            <Button className="bg-primary hover:bg-blue-700 text-white rounded-full px-6 shadow-lg shadow-blue-500/20">
              Login
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Background blobs */}
        <div className="absolute top-20 right-0 w-[500px] h-[500px] bg-blue-100/50 rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-cyan-100/50 rounded-full blur-3xl -z-10" />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-sm font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              Accepting New Patients
            </div>
            <h1 className="text-5xl sm:text-6xl font-display font-bold text-slate-900 leading-[1.1]">
              See the World <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">With Clarity</span>
            </h1>
            <p className="text-xl text-slate-600 max-w-lg leading-relaxed">
              Premium eye care and dental services across Zambia.
              We combine advanced technology with compassionate care.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <a href="#contact">
                <Button size="lg" className="h-12 px-8 rounded-full text-lg bg-slate-900 hover:bg-slate-800 shadow-xl w-full sm:w-auto">
                  Book Appointment
                </Button>
              </a>
              <a href="#locations">
                <Button size="lg" variant="outline" className="h-12 px-8 rounded-full text-lg border-2 w-full sm:w-auto">
                  Our Locations
                </Button>
              </a>
            </div>
          </div>

          <div className="relative lg:block hidden">
            <div className="relative w-full aspect-square rounded-[3rem] overflow-hidden shadow-2xl bg-gradient-to-br from-slate-100 to-white border-8 border-white">
              <img
                src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=800&q=80"
                alt="Eye Examination"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-xl border border-slate-100 max-w-xs">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold text-slate-900">Certified Experts</p>
                  <p className="text-xs text-slate-500">Ophthalmologists & Dentists</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section id="services" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Comprehensive Care</h2>
            <p className="text-slate-600 text-lg">From routine check-ups to specialized treatments, we provide full-spectrum care for your vision and dental health.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <ServiceCard
              title="Eye Examinations"
              desc="Comprehensive vision testing and eye health assessments using state-of-the-art equipment."
              icon={<Eye className="w-6 h-6 text-blue-600" />}
            />
            <ServiceCard
              title="Dental Services"
              desc="Professional dental cleaning, fillings, extractions and cosmetic dentistry procedures."
              icon={<CheckCircle2 className="w-6 h-6 text-cyan-600" />}
            />
            <ServiceCard
              title="Frames & Lenses"
              desc="Wide selection of designer frames and premium lenses tailored to your lifestyle."
              icon={<Eye className="w-6 h-6 text-purple-600" />}
            />
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6">Book an Appointment</h2>
              <p className="text-slate-600 mb-8 text-lg">
                Fill out the form below and our team will contact you to schedule your visit at the nearest branch.
              </p>

              <Form {...form}>
                <form onSubmit={form.handleSubmit((data) => contactMutation.mutate(data))} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="locationId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred Location</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-white border-slate-200 h-12 rounded-xl">
                              <SelectValue placeholder="Select a clinic location" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {locations?.map((loc) => (
                              <SelectItem key={loc.id} value={loc.id}>
                                {loc.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl><Input placeholder="John Doe" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl><Input placeholder="john@example.com" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="subject"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Inquiry Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select inquiry type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Appointment Request">Appointment Request</SelectItem>
                              <SelectItem value="General Inquiry">General Inquiry</SelectItem>
                              <SelectItem value="Pricing/Quote">Pricing/Quote</SelectItem>
                              <SelectItem value="Follow-up">Follow-up</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="department"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Department</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select department" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="general">General Reception</SelectItem>
                              <SelectItem value="optician">Optician / Eye Care</SelectItem>
                              <SelectItem value="dental">Dental Care</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message / Preferred Service</FormLabel>
                        <FormControl><Textarea rows={4} placeholder="Tell us how we can help..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full bg-primary hover:bg-blue-700" disabled={contactMutation.isPending}>
                    {contactMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                    Send Request
                  </Button>
                </form>
              </Form>
            </div>

            <div className="space-y-8">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 mb-6">Our Locations</h3>
                <div className="space-y-4">
                  <LocationRow city="Lusaka" address="Cairo Road, Main Branch" />
                  <LocationRow city="Ndola" address="President Avenue" />
                  <LocationRow city="Kasama" address="Town Centre" />
                </div>
              </div>
              <div className="h-[300px] bg-slate-100 rounded-3xl overflow-hidden relative">
                <div className="absolute inset-0 bg-slate-200 flex items-center justify-center">
                  <MapPin className="w-16 h-16 text-slate-300" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center font-bold">N</div>
                <span className="text-xl font-bold">Northern Opticians & Dental Services</span>
              </div>
              <p className="text-slate-400 max-w-sm">
                Providing quality optical and dental services to the community since 2010.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">Services</h4>
              <ul className="space-y-2 text-slate-400">
                <li>Eye Exams</li>
                <li>Dental Cleaning</li>
                <li>Contact Lenses</li>
                <li>Emergency Care</li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Contact</h4>
              <ul className="space-y-2 text-slate-400">
                <li>info@northernopticians.com</li>
                <li>+260 211 123 456</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-12 pt-8 text-center text-slate-500 text-sm">
            © 2024 Northern Opticians & Dental Services. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

function ServiceCard({ title, desc, icon }: { title: string, desc: string, icon: React.ReactNode }) {
  return (
    <Card className="border-none shadow-lg hover:shadow-xl transition-all duration-300 group">
      <CardContent className="p-8">
        <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center mb-6 group-hover:bg-blue-50 transition-colors">
          {icon}
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
        <p className="text-slate-500 leading-relaxed">{desc}</p>
      </CardContent>
    </Card>
  );
}

function LocationRow({ city, address }: { city: string, address: string }) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm text-blue-600">
        <MapPin className="w-5 h-5" />
      </div>
      <div>
        <h4 className="font-bold text-slate-900">{city}</h4>
        <p className="text-sm text-slate-500">{address}</p>
      </div>
      <div className="ml-auto text-sm text-green-600 font-medium flex items-center gap-1">
        <Clock className="w-4 h-4" /> Open Now
      </div>
    </div>
  );
}
