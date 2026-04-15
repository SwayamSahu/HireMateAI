import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import PageWrapper from '@/components/layout/PageWrapper';
import { useAuthStore } from '@/store/authStore';
import { usersApi } from '@/api/users';
import { useQueryClient } from '@tanstack/react-query';

const schema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  target_role: z.string().optional(),
  target_company: z.string().optional(),
  interview_date: z.string().optional(),
  is_hired: z.boolean().optional(),
  hired_company: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const ROLES = [
  { value: 'product_manager', label: 'Product Manager' },
  { value: 'software_engineer', label: 'Software Engineer' },
  { value: 'data_analyst', label: 'Data Analyst' },
  { value: 'business_analyst', label: 'Business Analyst' },
];

export default function Settings() {
  const { user, setUser } = useAuthStore();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: user?.full_name || '',
      target_role: user?.target_role || '',
      target_company: user?.target_company || '',
      interview_date: user?.interview_date || '',
      is_hired: user?.is_hired || false,
      hired_company: user?.hired_company || '',
    },
  });

  const isHired = watch('is_hired');

  const onSubmit = async (data: FormData) => {
    try {
      const updated = await usersApi.updateProfile(data);
      setUser(updated);
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Profile updated');
    } catch {
      toast.error('Something went wrong. Please try again.');
    }
  };

  return (
    <PageWrapper>
      <div className="max-w-xl mx-auto">
        <h1 className="text-2xl font-bold text-brand-dark mb-6">Settings</h1>

        <div className="bg-white rounded-2xl border border-border shadow-sm p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label htmlFor="full_name" className="block text-sm font-medium text-brand-dark mb-1">
                Full Name
              </label>
              <input
                id="full_name"
                type="text"
                {...register('full_name')}
                className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
              />
              {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>}
            </div>

            <div>
              <label htmlFor="target_role" className="block text-sm font-medium text-brand-dark mb-1">
                Target Role
              </label>
              <select
                id="target_role"
                {...register('target_role')}
                className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red bg-white"
              >
                <option value="">Select a role</option>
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
                {...register('target_company')}
                className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                placeholder="Google, Amazon, etc."
              />
            </div>

            <div>
              <label htmlFor="interview_date" className="block text-sm font-medium text-brand-dark mb-1">
                Interview Date
              </label>
              <input
                id="interview_date"
                type="date"
                {...register('interview_date')}
                className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                id="is_hired"
                type="checkbox"
                {...register('is_hired')}
                className="w-4 h-4 accent-brand-red"
              />
              <label htmlFor="is_hired" className="text-sm font-medium text-brand-dark">
                I got hired! 🎉
              </label>
            </div>

            {isHired && (
              <div>
                <label htmlFor="hired_company" className="block text-sm font-medium text-brand-dark mb-1">
                  Company Where Hired
                </label>
                <input
                  id="hired_company"
                  type="text"
                  {...register('hired_company')}
                  className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              aria-label="Save profile settings"
              className="w-full bg-brand-red text-white py-3 rounded-xl font-semibold hover:bg-red-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                'Save Changes'
              )}
            </button>
          </form>

          {/* Account info */}
          <div className="mt-6 pt-6 border-t border-border">
            <p className="text-sm text-gray-500">
              <span className="font-medium text-brand-dark">Email:</span> {user?.email}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              <span className="font-medium text-brand-dark">Plan:</span>{' '}
              <span className="capitalize">{user?.plan}</span>
            </p>
            <p className="text-sm text-gray-500 mt-1">
              <span className="font-medium text-brand-dark">Referral Code:</span>{' '}
              <span className="font-mono bg-surface px-2 py-0.5 rounded text-brand-red">{user?.referral_code}</span>
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
