import { Link } from 'react-router-dom';
import { CheckCircle, BarChart3, Target, ArrowRight, Star, Zap, Users } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';

const FEATURES = [
  {
    icon: Zap,
    title: 'AI-Powered Feedback',
    desc: 'Get detailed, structured feedback on clarity, depth, and delivery — not just a generic score.',
  },
  {
    icon: Target,
    title: 'Role-Specific Questions',
    desc: 'Real FAANG-level questions tailored for PM, SWE, Data Analyst, and Business Analyst roles.',
  },
  {
    icon: BarChart3,
    title: 'Benchmark Your Score',
    desc: 'See exactly how you compare to other candidates preparing for the same role this month.',
  },
];

const STEPS = [
  { num: '01', title: 'Choose Your Role', desc: 'Pick your target role, level, and interview type.' },
  { num: '02', title: 'Answer Questions', desc: 'The AI adapts in real-time, asking follow-ups when needed.' },
  { num: '03', title: 'Get Your Score', desc: 'Receive detailed feedback and your percentile ranking instantly.' },
];

const STATS = [
  { value: '10K+', label: 'Interviews Completed' },
  { value: '87%', label: 'Report Improvement' },
  { value: '4', label: 'Roles Covered' },
  { value: '15 min', label: 'Average Session' },
];

const PLANS = [
  {
    name: 'Free',
    price: '₹0',
    period: '/month',
    features: ['5 sessions per month', 'PM & SWE roles', 'AI feedback', 'Basic score report'],
    cta: 'Start Free',
    href: '/register',
    highlighted: false,
  },
  {
    name: 'Pro',
    price: '₹499',
    period: '/month',
    features: ['Unlimited sessions', 'All 4 roles', 'Detailed AI feedback', 'Benchmark & ranking', 'Share results'],
    cta: 'Get Pro',
    href: '/register',
    highlighted: true,
  },
  {
    name: 'Premium',
    price: '₹699',
    period: '/month',
    features: ['Everything in Pro', 'Growth roadmap', 'Priority support', 'Advanced analytics'],
    cta: 'Get Premium',
    href: '/register',
    highlighted: false,
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="bg-brand-dark text-white min-h-[90vh] flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 bg-brand-red/20 text-brand-red border border-brand-red/30 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
              <Star size={14} fill="currentColor" /> AI-Powered Mock Interviews
            </span>
            <h1 className="font-serif text-5xl sm:text-6xl leading-tight mb-6">
              Know exactly where you stand before your next interview
            </h1>
            <p className="text-gray-300 text-xl mb-8 max-w-2xl">
              Role-specific mock interviews with real-time AI feedback and benchmark scores.
              Walk in confident — not guessing.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 bg-brand-red text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-red-600 transition-colors"
              >
                Start Practicing Free <ArrowRight size={20} />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 border border-white/30 text-white px-8 py-4 rounded-xl text-lg font-medium hover:bg-white/10 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="bg-brand-red text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {STATS.map((s) => (
              <div key={s.label}>
                <div className="text-3xl font-bold">{s.value}</div>
                <div className="text-red-100 text-sm mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-brand-dark mb-4">
              Everything you need to ace your interview
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Stop practicing in the dark. HireMate gives you the structured feedback and data you need to improve fast.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-white rounded-2xl p-8 shadow-sm border border-border">
                <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center mb-4">
                  <f.icon size={24} className="text-brand-red" />
                </div>
                <h3 className="text-xl font-semibold text-brand-dark mb-2">{f.title}</h3>
                <p className="text-gray-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-brand-dark mb-4">How It Works</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {STEPS.map((step) => (
              <div key={step.num} className="relative text-center">
                <div className="w-16 h-16 bg-brand-dark text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {step.num}
                </div>
                <h3 className="text-xl font-semibold text-brand-dark mb-2">{step.title}</h3>
                <p className="text-gray-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 bg-surface" id="pricing">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-brand-dark mb-4">Simple, Transparent Pricing</h2>
            <p className="text-gray-600 text-lg">Start free. Upgrade when you're ready.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-8 ${
                  plan.highlighted
                    ? 'bg-brand-dark text-white ring-2 ring-brand-red scale-105'
                    : 'bg-white border border-border'
                }`}
              >
                {plan.highlighted && (
                  <span className="inline-block bg-brand-red text-white text-xs font-bold px-3 py-1 rounded-full mb-3">
                    MOST POPULAR
                  </span>
                )}
                <h3 className={`text-xl font-bold mb-1 ${plan.highlighted ? 'text-white' : 'text-brand-dark'}`}>
                  {plan.name}
                </h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className={plan.highlighted ? 'text-gray-300' : 'text-gray-500'}>{plan.period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm">
                      <CheckCircle size={16} className={plan.highlighted ? 'text-brand-red' : 'text-green-500'} />
                      <span className={plan.highlighted ? 'text-gray-300' : 'text-gray-600'}>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={plan.href}
                  className={`block text-center py-3 rounded-xl font-semibold transition-colors ${
                    plan.highlighted
                      ? 'bg-brand-red text-white hover:bg-red-600'
                      : 'bg-surface text-brand-dark hover:bg-gray-100 border border-border'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-brand-red text-white py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="font-serif text-4xl mb-4">
            Ready to ace your next interview?
          </h2>
          <p className="text-red-100 text-xl mb-8">
            Join thousands of candidates who practice smarter with HireMate.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 bg-white text-brand-red px-8 py-4 rounded-xl text-lg font-semibold hover:bg-gray-100 transition-colors"
          >
            Start Free Today <ArrowRight size={20} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-brand-dark text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <span className="text-xl font-bold text-white">
              Hire<span className="text-brand-red">Mate</span>
            </span>
            <p className="text-sm">
              © {new Date().getFullYear()} HireMate. Know exactly where you stand.
            </p>
            <div className="flex gap-6 text-sm">
              <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
              <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
              <Link to="/register" className="hover:text-white transition-colors">Sign Up</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
