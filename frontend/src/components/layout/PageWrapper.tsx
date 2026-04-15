import Navbar from './Navbar';
import Sidebar from './Sidebar';

interface PageWrapperProps {
  children: React.ReactNode;
  className?: string;
}

export default function PageWrapper({ children, className = '' }: PageWrapperProps) {
  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className={`flex-1 p-6 ${className}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
