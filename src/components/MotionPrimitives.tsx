import { type ReactNode } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#9E7B47] via-[#5C1E2E] to-[#9E7B47] origin-left z-50 pointer-events-none"
    />
  );
}

/**
 * Bi-directional scroll reveal: animates smoothly whenever the user scrolls
 * either down into or back up into a section (once: false).
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 22,
  x = 0,
  scale = 0.985,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
  scale?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y, x, scale }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.08 }}
      transition={{ duration: 0.62, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealStagger({
  children,
  className = '',
  stagger = 0.08,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.06 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20, scale: 0.975 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.56, ease: EDITORIAL_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Word-by-word editorial headline reveal that replays cleanly whether the visitor
 * scrolls down or back up into view. Optionally italicizes the final word in maroon.
 */
export function AnimatedWords({
  text,
  italicLast = false,
  italicClassName = 'italic font-normal text-[#5C1E2E]',
  className = '',
  stagger = 0.055,
}: {
  text: string;
  italicLast?: boolean;
  italicClassName?: string;
  className?: string;
  stagger?: number;
}) {
  const words = text.trim().split(/\s+/).filter(Boolean);

  return (
    <motion.span
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.15 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={`inline-block ${className}`}
    >
      {words.map((word, idx) => {
        const isLast = italicLast && idx === words.length - 1;
        return (
          <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom pb-[0.06em]">
            <motion.span
              variants={{
                hidden: { opacity: 0, y: '55%' },
                visible: {
                  opacity: 1,
                  y: '0%',
                  transition: { duration: 0.55, ease: EDITORIAL_EASE },
                },
              }}
              className={`inline-block ${isLast ? italicClassName : ''}`}
            >
              {word}
            </motion.span>
            {idx < words.length - 1 ? '\u00A0' : ''}
          </span>
        );
      })}
    </motion.span>
  );
}
