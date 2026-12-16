// Avatar assets mapping
import avatar1 from '../assets/avatars/avatar1.webp';
import avatar2 from '../assets/avatars/avatar2.webp';
import avatar3 from '../assets/avatars/avatar3.webp';
import avatar4 from '../assets/avatars/avatar4.webp';
import avatar5 from '../assets/avatars/avatar5.webp';
import avatar6 from '../assets/avatars/avatar6.webp';
import avatar7 from '../assets/avatars/avatar7.webp';
import avatar8 from '../assets/avatars/avatar8.webp';
import avatar9 from '../assets/avatars/avatar9.webp';
import avatar10 from '../assets/avatars/avatar10.webp';
import avatar11 from '../assets/avatars/avatar11.webp';
import avatar12 from '../assets/avatars/avatar12.webp';
import avatar13 from '../assets/avatars/avatar13.webp';
import avatar14 from '../assets/avatars/avatar14.webp';

export const AVATARS = [
  avatar1, avatar2, avatar3, avatar4, avatar5,
  avatar6, avatar7, avatar8, avatar9, avatar10,
  avatar11, avatar12, avatar13, avatar14
];

export const getAvatarUrl = (index: number) => {
  if (index >= 0 && index < AVATARS.length) {
    return AVATARS[index];
  }
  return avatar1; // Fallback
};
