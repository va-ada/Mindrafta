import React from 'react';
import { motion } from 'framer-motion';
import './GlassCard.css';

interface GlassCardProps {
    children: React.ReactNode;
    className?: string;
    variant?: 'frosted' | 'clear' | 'neon';
    hoverEffect?: boolean;
    onClick?: () => void;
    delay?: number;
}

const GlassCard: React.FC<GlassCardProps> = ({
    children,
    className = '',
    variant = 'frosted',
    hoverEffect = true,
    onClick,
    delay = 0
}) => {
    return (
        <motion.div
            className={`glass-card ${variant} ${className}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay }}
            whileHover={hoverEffect ? {
                y: -5,
                boxShadow: '0 15px 30px rgba(0,0,0,0.1), 0 0 20px rgba(99, 102, 241, 0.2)'
            } : {}}
            whileTap={hoverEffect ? { scale: 0.98 } : {}}
            onClick={onClick}
        >
            {children}
        </motion.div>
    );
};

export default GlassCard;
