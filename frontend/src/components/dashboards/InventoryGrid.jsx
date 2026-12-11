import { motion } from 'framer-motion';
import { Package, ArrowRight } from 'lucide-react';

export default function InventoryGrid({ items = [] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-8">
      {items.map((item, idx) => (
        <motion.div
          key={item.id || item._id || item.code || item.name}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.4, delay: idx * 0.15 }}
          whileHover={{ y: -6, transition: { duration: 0.2 } }}
          className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-lg transition-shadow duration-300 cursor-pointer group"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-blue-50 dark:bg-slate-700 rounded-lg text-bdu-blue dark:text-blue-400 group-hover:bg-bdu-blue group-hover:text-white transition-colors duration-300">
              <Package className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              In Stock: {item.qty}
            </span>
          </div>
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100 group-hover:text-bdu-blue dark:group-hover:text-blue-400 transition-colors">
            {item.name}
          </h3>
          <p className="text-slate-500 text-sm mt-1">{item.category}</p>
          <div className="mt-6 flex items-center gap-2 text-sm text-bdu-blue dark:text-blue-400 font-semibold">
            <span>View Details</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}