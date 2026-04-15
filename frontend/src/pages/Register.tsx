import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '@/api/auth';
import { useAuthStore } from '@/store/authStore';

const step1Schema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string(),
}).refine((d) => d.password === d.confirm_password, {
  message: "Passwords don't match",
  path: ['confirm_password'],
});

const step2Schema = z.object({
  target_role: z.string().optional(),
  target_company: z.string().optional(),
  interview_date: z.string().optional(),
  referral_code: z.string().optional(),
});

type Step1Data = z.infer<typeof step1Schema>;
type Step2Data = z.infer<typeof step2Schema>;

const ROLES = [
  { value: 'product_manager', label: 'Product Manager' },
  { value: 'software_engineer', label: 'Software Engineer' },
  { value: 'data_analyst', label: 'Data Analyst' },
  { value: 'business_analyst', label: 'Business Analyst' },
];

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAccessToken, setUser } = useAuthStore();
  const [step, setStep] = useState(1);
  const [showPw, setShowPw] = useState(false);
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null);

  const refCode = searchParams.get('ref') || '';

  const {
    register: reg1,
    handleSubmit: handle1,
    formState: { errors: err1 },
  } = useForm<Step1Data>({ resolver: zodResolver(step1Schema) });

  const {
    register: reg2,
    handleSubmit: handle2,
    formState: { errors: err2, isSubmitting },
  } = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
    defaultValues: { referral_code: refCode },
  });

  const onStep1 = (data: Step1Data) => {
    setStep1Data(data);
    setStep(2);
  };

  const onStep2 = async (data: Step2Data) => {
    if (!step1Data) return;
    try {
      const res = await authApi.register({
        email: step1Data.email,
        password: step1Data.password,
        full_name: step1Data.full_name,
        target_role: data.target_role || undefined,
        target_company: data.target_company || undefined,
        interview_date: data.interview_date || undefined,
        referral_code: data.referral_code || undefined,
      });
      setAccessToken(res.access_token);
      setUser(res.user);
      toast.success('Welcome to HireMate! 🎉');
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.detail?.message || 'Registration failed';
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="text-2xl font-bold text-brand-dark">
            Hire<span className="text-brand-red">Mate</span>
          </Link>
          <h1 className="text-2xl font-bold text-brand-dark mt-4">Create your account</h1>
          <div className="flex items-center justify-center gap-2 mt-3">
            {[1, 2].map((s) => (
              <div
                key={s}
                className={`h-1.5 w-16 rounded-full transition-colors ${
                  s <= step ? 'bg-brand-red' : 'bg-gray-200'
                }`}
              />
            ))}
            <span className="text-xs text-gray-500 ml-2">Step {step} of 2</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
          {step === 1 && (
            <form onSubmit={handle1(onStep1)} className="space-y-4">
              <div>
                <label htmlFor="full_name" className="block text-sm font-medium text-brand-dark mb-1">
                  Full Name
                </label>
                <input
                  id="full_name"
                  type="text"
                  {...reg1('full_name')}
                  className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                  placeholder="Jane Smith"
                />
                {err1.full_name && <p className="text-red-500 text-xs mt-1">{err1.full_name.message}</p>}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-brand-dark mb-1">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...reg1('email')}
                  className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                  placeholder="you@example.com"
                />
                {err1.email && <p className="text-red-500 text-xs mt-1">{err1.email.message}</p>}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-brand-dark mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPw ? 'text' : 'password'}
                    {...reg1('password')}
                    className="w-full border border-border rounded-xl px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                    placeholder="Min 8 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {err1.password && <p className="text-red-500 text-xs mt-1">{err1.password.message}</p>}
              </div>

              <div>
                <label htmlFor="confirm_password" className="block text-sm font-medium text-brand-dark mb-1">
                  Confirm Password
                </label>
                <input
                  id="confirm_password"
                  type="password"
                  {...reg1('confirm_password')}
                  className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                  placeholder="••••••••"
                />
                {err1.confirm_password && (
                  <p className="text-red-500 text-xs mt-1">{err1.confirm_password.message}</p>
                )}
              </div>

              <button
                type="submit"
                aria-label="Continue to step 2"
                className="w-full bg-brand-red text-white py-3 rounded-xl font-semibold hover:bg-red-600 transition-colors flex items-center justify-center gap-2"
              >
                Continue <ArrowRight size={18} />
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handle2(onStep2)} className="space-y-4">
              <div>
                <label htmlFor="target_role" className="block text-sm font-medium text-brand-dark mb-1">
                  Target Role
                </label>
                <select
                  id="target_role"
                  {...reg2('target_role')}
                  className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red bg-white"
                >
                  <option value="">Select a role (optional)</option>
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="target_company" className="block text-sm font-medium text-brand-dark mb-1">
                  Target Company
                </label>
                <input
                  id="target_company"
                  type="text"
                  {...reg2('target_company')}
                  className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                  placeholder="Google, Amazon, etc. (optional)"
                />
              </div>

              <div>
                <label htmlFor="interview_date" className="block text-sm font-medium text-brand-dark mb-1">
                  Interview Date
                </label>
                <input
                  id="interview_date"
                  type="date"
                  {...reg2('interview_date')}
                  className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                />
              </div>

              <div>
                <label htmlFor="referral_code" className="block text-sm font-medium text-brand-dark mb-1">
                  Referral Code <span className="text-gray-400">(optional)</span>
                </label>
                <input
                  id="referral_code"
                  type="text"
                  {...reg2('referral_code')}
                  className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red uppercase"
                  placeholder="8-character code"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  aria-label="Go back to step 1"
                  className="flex items-center gap-2 px-4 py-3 border border-border rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  aria-label="Create account"
                  className="flex-1 bg-brand-red text-white py-3 rounded-xl font-semibold hover:bg-red-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    'Create Account'
                  )}
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-sm text-gray-600 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-red font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
