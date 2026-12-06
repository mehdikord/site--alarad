import { Instagram, MessageCircle, MessageSquareText, MessagesSquare, PlayCircle, Send } from 'lucide-react';
import type { SocialKey } from '@/lib/site-content-shared';

const ICONS: Record<SocialKey, React.ElementType> = {
  instagram: Instagram,
  telegram: Send,
  whatsapp: MessageCircle,
  eitaa: MessagesSquare,
  bale: MessageSquareText,
  aparat: PlayCircle,
};

export function SocialIcon({ name, className }: { name: SocialKey; className?: string }) {
  const Icon = ICONS[name] ?? MessageCircle;
  return <Icon className={className} strokeWidth={1.6} aria-hidden />;
}

/** tel: href from a Persian/Latin, dashed or spaced number */
export function telHref(number: string) {
  const latin = number.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  return `tel:${latin.replace(/[^\d+]/g, '')}`;
}
