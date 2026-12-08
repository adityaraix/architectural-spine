import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, Globe, MapPin, Clock, ArrowRight, ArrowLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { companyApi } from '@/lib/api';
import { useOnboarding } from '@/contexts/OnboardingContext';

const companySetupSchema = z.object({
  name: z.string().min(2, 'Company name must be at least 2 characters'),
  description: z.string().optional().transform(val => val === '' ? undefined : val),
  industry: z.string().optional().transform(val => val === '' ? undefined : val),
  companySize: z.string().optional().transform(val => val === '' ? undefined : val),
  website: z.string().url('Please enter a valid URL').optional().or(z.literal('').transform(() => undefined)),
  phone: z.string().optional().transform(val => val === '' ? undefined : val),
  address: z.string().optional().transform(val => val === '' ? undefined : val),
  city: z.string().optional().transform(val => val === '' ? undefined : val),
  country: z.string().optional().transform(val => val === '' ? undefined : val),
  timezone: z.string().optional().transform(val => val === '' ? undefined : val),
});

type CompanySetupForm = z.infer<typeof companySetupSchema>;

const industries = [
  'Technology', 'Healthcare', 'Finance', 'Education', 'Manufacturing',
  'Retail', 'Consulting', 'Real Estate', 'Media', 'Non-profit', 'Other'
];

const companySizes = [
  '1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'
];

const timezones = [
  'UTC-12:00', 'UTC-11:00', 'UTC-10:00', 'UTC-09:00', 'UTC-08:00',
  'UTC-07:00', 'UTC-06:00', 'UTC-05:00', 'UTC-04:00', 'UTC-03:00',
  'UTC-02:00', 'UTC-01:00', 'UTC+00:00', 'UTC+01:00', 'UTC+02:00',
  'UTC+03:00', 'UTC+04:00', 'UTC+05:00', 'UTC+05:30', 'UTC+06:00',
  'UTC+07:00', 'UTC+08:00', 'UTC+09:00', 'UTC+10:00', 'UTC+11:00', 'UTC+12:00'
];

export default function CompanySetup() {
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { companyName } = useOnboarding();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<CompanySetupForm>({
    resolver: zodResolver(companySetupSchema),
    defaultValues: {
      name: companyName,
    },
  });

  // Load existing company profile
  useEffect(() => {
    const loadCompanyProfile = async () => {
      try {
        const response = await companyApi.getProfile();
        const profile = response.data;
        
        // Only set form values for fields that are allowed in UpdateCompanyProfileDto
        const allowedFields = [
          'name', 'description', 'industry', 'companySize', 
          'website', 'phone', 'address', 'city', 'country', 
          'timezone', 'workingHours'
        ];
        
        allowedFields.forEach((key) => {
          if (profile[key]) {
            setValue(key as keyof CompanySetupForm, profile[key]);
          }
        });
      } catch (error) {
        console.error('🔧 CompanySetup: Failed to load company profile:', error);
      }
    };

    loadCompanyProfile();
  }, [setValue]);

  const onSubmit = async (data: CompanySetupForm) => {
    setIsLoading(true);
    
    try {
      // Only include fields that are allowed in UpdateCompanyProfileDto
      const allowedFields = [
        'name', 'description', 'industry', 'companySize', 
        'website', 'phone', 'address', 'city', 'country', 
        'timezone', 'workingHours'
      ];
      
      // Filter and clean data
      const cleanedData = Object.fromEntries(
        Object.entries(data)
          .filter(([key, value]) => 
            allowedFields.includes(key) && 
            value !== '' && 
            value !== undefined && 
            value !== null
          )
      );
      
      const response = await companyApi.updateProfile(cleanedData);
      
      toast({
        title: 'Company Profile Updated!',
        description: 'Your company information has been saved successfully.',
      });
      
      // Navigate to department setup
      navigate('/onboarding/departments');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to update company profile. Please try again.';
      
      toast({
        title: 'Update Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 3));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/10 p-4">
      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -right-1/4 w-1/2 h-1/2 bg-gradient-to-br from-primary/10 to-secondary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-1/4 -left-1/4 w-1/2 h-1/2 bg-gradient-to-tr from-secondary/10 to-primary/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl relative"
      >
        <Card className="border border-border/50 shadow-elevated backdrop-blur-sm bg-card/95">
          <CardHeader className="text-center pb-6">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex justify-center mb-4"
            >
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary shadow-glow-teal">
                <Building2 className="w-8 h-8 text-primary-foreground" />
              </div>
            </motion.div>
            <CardTitle className="text-2xl font-heading font-bold">
              Complete Your Company Profile
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Help us set up your workspace with some basic information
            </CardDescription>
            
            {/* Progress Indicator */}
            <div className="flex justify-center mt-6">
              <div className="flex items-center space-x-2">
                {[1, 2, 3].map((step) => (
                  <div key={step} className="flex items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                        step <= currentStep
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {step}
                    </div>
                    {step < 3 && (
                      <div
                        className={`w-8 h-0.5 mx-2 transition-colors ${
                          step < currentStep ? 'bg-primary' : 'bg-muted'
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-0">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 1: Basic Information */}
              {currentStep === 1 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-medium">
                      Company Name *
                    </Label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="name"
                        placeholder="Your Company Ltd."
                        className="pl-10 h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                        {...register('name')}
                      />
                    </div>
                    {errors.name && (
                      <p className="text-xs text-destructive">{String(errors.name.message)}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-medium">
                      Company Description
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Tell us about your company..."
                      className="min-h-[100px] bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                      {...register('description')}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="industry" className="text-sm font-medium">
                        Industry
                      </Label>
                      <Select 
                        value={watch('industry') || ''} 
                        onValueChange={(value) => setValue('industry', value)}
                      >
                        <SelectTrigger className="h-11 bg-muted/30 border-border/50">
                          <SelectValue placeholder="Select industry" />
                        </SelectTrigger>
                        <SelectContent>
                          {industries.map((industry) => (
                            <SelectItem key={industry} value={industry}>
                              {industry}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="companySize" className="text-sm font-medium">
                        Company Size
                      </Label>
                      <Select 
                        value={watch('companySize') || ''} 
                        onValueChange={(value) => setValue('companySize', value)}
                      >
                        <SelectTrigger className="h-11 bg-muted/30 border-border/50">
                          <SelectValue placeholder="Select size" />
                        </SelectTrigger>
                        <SelectContent>
                          {companySizes.map((size) => (
                            <SelectItem key={size} value={size}>
                              {size} employees
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Contact Information */}
              {currentStep === 2 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="website" className="text-sm font-medium">
                      Website
                    </Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="website"
                        type="url"
                        placeholder="https://yourcompany.com"
                        className="pl-10 h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                        {...register('website')}
                      />
                    </div>
                    {errors.website && (
                      <p className="text-xs text-destructive">{String(errors.website.message)}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-sm font-medium">
                      Phone Number
                    </Label>
                    <Input
                      id="phone"
                      placeholder="+1 (555) 123-4567"
                      className="h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                      {...register('phone')}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address" className="text-sm font-medium">
                      Address
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                      <Textarea
                        id="address"
                        placeholder="123 Business Street, Suite 100"
                        className="pl-10 min-h-[80px] bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                        {...register('address')}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city" className="text-sm font-medium">
                        City
                      </Label>
                      <Input
                        id="city"
                        placeholder="New York"
                        className="h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                        {...register('city')}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="country" className="text-sm font-medium">
                        Country
                      </Label>
                      <Input
                        id="country"
                        placeholder="United States"
                        className="h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                        {...register('country')}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Preferences */}
              {currentStep === 3 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="timezone" className="text-sm font-medium">
                      Timezone
                    </Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Select 
                        value={watch('timezone') || ''} 
                        onValueChange={(value) => setValue('timezone', value)}
                      >
                        <SelectTrigger className="pl-10 h-11 bg-muted/30 border-border/50">
                          <SelectValue placeholder="Select timezone" />
                        </SelectTrigger>
                        <SelectContent>
                          {timezones.map((tz) => (
                            <SelectItem key={tz} value={tz}>
                              {tz}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="bg-muted/30 p-4 rounded-lg">
                    <h4 className="font-medium text-sm mb-2">What's Next?</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Set up your departments and organizational structure</li>
                      <li>• Invite your team members to join</li>
                      <li>• Configure company policies and settings</li>
                      <li>• Start managing attendance and leaves</li>
                    </ul>
                  </div>
                </motion.div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-6">
                {currentStep > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={prevStep}
                    className="flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Previous
                  </Button>
                ) : (
                  <div />
                )}

                {currentStep < 3 ? (
                  <Button
                    type="button"
                    onClick={nextStep}
                    className="flex items-center gap-2 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="flex items-center gap-2 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-glow-teal"
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          Continue Setup
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </motion.div>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          © 2026 GatiGrid. Built for enterprise excellence.
        </p>
      </motion.div>
    </div>
  );
}