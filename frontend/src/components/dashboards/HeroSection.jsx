import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';

export default function HeroSection() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2, delayChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 25 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
  };

  return (
    <motion.div 
      className="relative bg-gradient-to-r from-bdu-blue via-blue-900 to-indigo-950 text-white rounded-2xl p-8 md:p-12 overflow-hidden shadow-xl"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={itemVariants} className="max-w-2xl z-10 relative">
        <span className="bg-bdu-gold/20 text-bdu-gold text-xs uppercase font-bold tracking-wider px-3 py-1 rounded-full border border-bdu-gold/30">
          Official BDU System
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold mt-4 leading-tight">
          Bahir Dar University <br />
          <span className="text-bdu-gold">Smart Store System</span>
        </h1>
        <p className="text-slate-300 mt-4 text-sm md:text-base">
          Manage campus inventory requests, equipment allocations, and store dispatching in real time.
        </p>
      </motion.div>

      {/* Floating Animated Badge */}
      <motion.div 
        className="absolute right-8 bottom-8 bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/10 hidden md:block"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="flex items-center gap-3 text-white">
          <ShieldCheck className="w-8 h-8 text-bdu-gold" />
          <div>
            <p className="text-sm font-bold">Verified Requisition</p>
            <p className="text-xs text-slate-300">BDU Workflow Approved</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}