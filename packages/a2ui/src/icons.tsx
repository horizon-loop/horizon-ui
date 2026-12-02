import type { ReactNode } from "react";
import { Icons, wrapIcon } from "@horizonloop/ui";
import {
  CreditCard, FastForward, Heart, HeartOff, MapPin, Phone, Printer, Rewind, ShoppingCart, SkipBack, SkipForward, StarHalf, StarOff,
  Volume1, Volume2, VolumeOff, VolumeX,
} from "lucide-react";

type IconComponent = (props: { size?: number }) => ReactNode;

/** The A2UI basic catalog's icon names, drawn with HorizonUI icons (and Lucide glyphs HorizonUI does not name). */
const BASIC: Record<string, IconComponent> = {
  accountCircle: Icons.User, add: Icons.Plus, arrowBack: Icons.ArrowLeft, arrowForward: Icons.ArrowRight, attachFile: Icons.Paperclip,
  calendarToday: Icons.Calendar, call: wrapIcon("Phone", Phone), camera: Icons.Image, check: Icons.Check, close: Icons.Close,
  delete: Icons.Trash, download: Icons.Download, edit: Icons.Edit, event: Icons.Calendar, error: Icons.Error,
  fastForward: wrapIcon("FastForward", FastForward), favorite: wrapIcon("Heart", Heart), favoriteOff: wrapIcon("HeartOff", HeartOff),
  folder: Icons.Folder, help: Icons.Help, home: Icons.Home, info: Icons.Info, locationOn: wrapIcon("MapPin", MapPin), lock: Icons.Lock,
  lockOpen: Icons.Unlock, mail: Icons.Mail, menu: Icons.Menu, moreVert: Icons.MoreVertical, moreHoriz: Icons.MoreHorizontal,
  notificationsOff: Icons.BellOff, notifications: Icons.Bell, pause: Icons.Pause, payment: wrapIcon("CreditCard", CreditCard),
  person: Icons.User, phone: wrapIcon("Phone", Phone), photo: Icons.Image, play: Icons.Play, print: wrapIcon("Printer", Printer),
  refresh: Icons.Refresh, rewind: wrapIcon("Rewind", Rewind), search: Icons.Search, send: Icons.Send, settings: Icons.Settings,
  share: Icons.Share, shoppingCart: wrapIcon("ShoppingCart", ShoppingCart), skipNext: wrapIcon("SkipForward", SkipForward),
  skipPrevious: wrapIcon("SkipBack", SkipBack), star: Icons.Star, starHalf: wrapIcon("StarHalf", StarHalf), starOff: wrapIcon("StarOff", StarOff),
  stop: Icons.Stop, upload: Icons.Upload, visibility: Icons.Eye, visibilityOff: Icons.EyeOff, volumeDown: wrapIcon("Volume1", Volume1),
  volumeMute: wrapIcon("VolumeX", VolumeX), volumeOff: wrapIcon("VolumeOff", VolumeOff), volumeUp: wrapIcon("Volume2", Volume2),
  warning: Icons.Warning,
};

const HORIZON = Icons as unknown as Record<string, IconComponent | undefined>;

/** An icon by HorizonUI name ("GitBranch") or A2UI basic name ("arrowBack"); unknown names draw nothing. */
export function icon(name: string | undefined, size = 14): ReactNode {
  if (!name) return undefined;
  const Glyph = HORIZON[name] ?? BASIC[name];
  return Glyph ? <Glyph size={size} /> : undefined;
}
