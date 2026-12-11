import { motion } from 'framer-motion';

export default function PageWrapper({ children }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="w-full flex-1 p-6"
    >
      {children}
    </motion.main>
  );
}