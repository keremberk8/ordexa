'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { createServiceCall } from '@/lib/db/services/serviceCallService';

interface ServiceFabProps {
  cafeId: string | null;
  tableId: string | null;
  enableWaiterCall: boolean;
  enableBillRequest: boolean;
  billRequestType: 'cash' | 'card' | 'both';
}

export default function ServiceFab({
  cafeId,
  tableId,
  enableWaiterCall,
  enableBillRequest,
  billRequestType,
}: ServiceFabProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleServiceCall = async (type: 'waiter' | 'bill_cash' | 'bill_card') => {
    if (!cafeId || !tableId) return;

    setIsSubmitting(true);
    try {
      // Map type values to match serviceCallService expectations
      const callTypeMap = {
        'waiter': 'garson' as const,
        'bill_cash': 'hesap_nakit' as const,
        'bill_card': 'hesap_kart' as const,
      };
      
      await createServiceCall({
        cafeId,
        tableId,
        callType: callTypeMap[type],
      });
      setIsOpen(false);
    } catch (error) {
      console.error('Service call error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-3 mb-4 items-end"
          >
            {enableWaiterCall && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.1 }}
              >
                <Button
                  onClick={() => handleServiceCall('waiter')}
                  disabled={isSubmitting}
                  className="w-48 h-12 rounded-full shadow-lg bg-primary hover:bg-primary/90 text-white flex items-center gap-2"
                >
                  <span className="text-xl">🧑‍🍳</span>
                  <span>Garson Çağır</span>
                </Button>
              </motion.div>
            )}
            {enableBillRequest && billRequestType !== 'card' && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.2 }}
              >
                <Button
                  onClick={() => handleServiceCall('bill_cash')}
                  disabled={isSubmitting}
                  className="w-48 h-12 rounded-full shadow-lg bg-secondary hover:bg-secondary/90 text-white flex items-center gap-2"
                >
                  <span className="text-xl">💵</span>
                  <span>Nakit Ödeme</span>
                </Button>
              </motion.div>
            )}
            {enableBillRequest && billRequestType !== 'cash' && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.3 }}
              >
                <Button
                  onClick={() => handleServiceCall('bill_card')}
                  disabled={isSubmitting}
                  className="w-48 h-12 rounded-full shadow-lg bg-secondary hover:bg-secondary/90 text-white flex items-center gap-2"
                >
                  <span className="text-xl">💳</span>
                  <span>Kartla Ödeme</span>
                </Button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      >
        <Button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-16 h-16 rounded-full shadow-2xl flex items-center justify-center text-3xl transition-all ${
            isOpen ? 'bg-destructive hover:bg-destructive/90' : 'bg-primary hover:bg-primary/90'
          }`}
        >
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.span
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                ✕
              </motion.span>
            ) : (
              <motion.span
                key="open"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                🔔
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </motion.div>

      {/* Success Animation */}
      <AnimatePresence>
        {isSubmitting && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <div className="w-20 h-20 rounded-full bg-green-500 flex items-center justify-center text-white text-3xl shadow-2xl">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 10 }}
              >
                ✓
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
