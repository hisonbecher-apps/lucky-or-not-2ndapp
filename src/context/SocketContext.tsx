import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAppContext } from './AppContext';

const DEFAULT_SOCKET_URL = import.meta.env.VITE_BACKEND_URL || '';

interface SocketContextType {
  socket: Socket | null;
  onlineCount: number;
  invitation: { from: string; fromSocketId: string } | null;
  setInvitation: (inv: { from: string; fromSocketId: string } | null) => void;
  shortStrawInvite: { from: string; fromSocketId: string; gameId: string } | null;
  setShortStrawInvite: (inv: { from: string; fromSocketId: string; gameId: string } | null) => void;
  spinBottleInvite: { from: string; fromSocketId: string; gameId: string } | null;
  setSpinBottleInvite: (inv: { from: string; fromSocketId: string; gameId: string } | null) => void;
  brideBouquetInvite: { from: string; fromSocketId: string; gameId: string } | null;
  setBrideBouquetInvite: (inv: { from: string; fromSocketId: string; gameId: string } | null) => void;
  wheelOfFortuneInvite: { from: string; fromSocketId: string; gameId: string } | null;
  setWheelOfFortuneInvite: (inv: { from: string; fromSocketId: string; gameId: string } | null) => void;
  coinFlipInvite: { from: string; fromSocketId: string; gameId: string } | null;
  setCoinFlipInvite: (inv: { from: string; fromSocketId: string; gameId: string } | null) => void;
  isWaitingForOpponent: boolean;
  setWaitingForOpponent: (isWaiting: boolean) => void;
  waitingOpponentName: string | null;
  setWaitingOpponentName: (name: string | null) => void;
  pendingMatchEvent: { event: string; data: any } | null;
  clearPendingMatchEvent: () => void;
  fetchOnlineUsers: () => Promise<{id: string; name: string}[]>;
  findMatch: () => void;
  challengeUser: (targetName: string) => void;
  makeChoice: (gameId: string, choice: string) => void;
  socketUrl: string;
  setSocketUrl: (url: string) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, showToast } = useAppContext();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [socketUrl, setSocketUrlState] = useState(() => localStorage.getItem('custom_socket_url') || DEFAULT_SOCKET_URL);
  const [onlineCount, setOnlineCount] = useState(0);
  const [invitation, setInvitation] = useState<{ from: string; fromSocketId: string } | null>(null);
  const [shortStrawInvite, setShortStrawInvite] = useState<{ from: string; fromSocketId: string; gameId: string } | null>(null);
  const [spinBottleInvite, setSpinBottleInvite] = useState<{ from: string; fromSocketId: string; gameId: string } | null>(null);
  const [brideBouquetInvite, setBrideBouquetInvite] = useState<{ from: string; fromSocketId: string; gameId: string } | null>(null);
  const [wheelOfFortuneInvite, setWheelOfFortuneInvite] = useState<{ from: string; fromSocketId: string; gameId: string } | null>(null);
  const [coinFlipInvite, setCoinFlipInvite] = useState<{ from: string; fromSocketId: string; gameId: string } | null>(null);
  const [isWaitingForOpponent, setWaitingForOpponent] = useState(false);
  const [waitingOpponentName, setWaitingOpponentName] = useState<string | null>(null);
  const [pendingMatchEvent, setPendingMatchEvent] = useState<{ event: string; data: any } | null>(null);

  const clearPendingMatchEvent = () => setPendingMatchEvent(null);

  const setSocketUrl = (url: string) => {
    localStorage.setItem('custom_socket_url', url);
    setSocketUrlState(url);
  };

  const findMatch = () => {
    socket?.emit('find_random_match');
  };

  const challengeUser = (targetName: string) => {
    socket?.emit('challenge_user', targetName);
  };

  const makeChoice = (gameId: string, choice: string) => {
    socket?.emit('make_choice', { gameId, choice });
  };

  const fetchOnlineUsers = (): Promise<{id: string; name: string}[]> => {
    return new Promise((resolve) => {
      if (!socket || !socket.connected) {
        resolve([]);
        return;
      }
      
      const timeout = setTimeout(() => {
        socket.off('online_users_list', handleList);
        resolve([]);
      }, 5000);
      
      const handleList = (users: {id: string; name: string}[]) => {
        clearTimeout(timeout);
        socket.off('online_users_list', handleList);
        resolve(users);
      };
      
      socket.on('online_users_list', handleList);
      socket.emit('get_online_users');
    });
  };

  useEffect(() => {
    if (import.meta.env.VITE_WEB_DEMO === 'true') return;
    if (!socketUrl || socketUrl.trim().length === 0) return;
    const newSocket = io(socketUrl);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      if (user) {
        newSocket.emit('join', { id: user.email, name: user.name });
      }
    });

    newSocket.on('online_users_count', (count: number) => {
      setOnlineCount(count);
    });

    newSocket.on('receive_challenge', (data) => {
      setInvitation(data);
    });

    newSocket.on('receive_short_straw_invite', (data) => {
      setShortStrawInvite(data);
    });

    newSocket.on('receive_spin_bottle_invite', (data) => {
      setSpinBottleInvite(data);
    });

    newSocket.on('receive_bride_bouquet_invite', (data) => {
      setBrideBouquetInvite(data);
    });
    
    newSocket.on('receive_wheel_of_fortune_invite', (data) => {
      setWheelOfFortuneInvite(data);
    });

    newSocket.on('receive_coin_flip_invite', (data) => {
      setCoinFlipInvite(data);
    });

    newSocket.on('user_not_found', () => {
      setWaitingForOpponent(false);
      setWaitingOpponentName(null);
      showToast('No match found or player is offline.', 'error');
    });

    newSocket.on('challenge_sent', (data?: { to?: string }) => {
      setWaitingForOpponent(true);
      if (data?.to) setWaitingOpponentName(data.to);
    });

    newSocket.on('invite_sent', (data?: { to?: string }) => {
      setWaitingForOpponent(true);
      if (data?.to) setWaitingOpponentName(data.to);
    });

    // Clear waiting state and buffer the start payload so newly mounted game screens never miss it
    const handleGameStarted = (event: string) => (data: any) => {
      setWaitingForOpponent(false);
      setWaitingOpponentName(null);
      setPendingMatchEvent({ event, data });
    };

    newSocket.on('short_straw_started', handleGameStarted('short_straw_started'));
    newSocket.on('spin_bottle_started', handleGameStarted('spin_bottle_started'));
    newSocket.on('bride_bouquet_started', handleGameStarted('bride_bouquet_started'));
    newSocket.on('wheel_of_fortune_started', handleGameStarted('wheel_of_fortune_started'));
    newSocket.on('coin_flip_started', handleGameStarted('coin_flip_started'));
    newSocket.on('match_found', handleGameStarted('match_found'));
    
    newSocket.on('waiting_for_match', () => {
      setWaitingForOpponent(true);
    });

    return () => {
      newSocket.disconnect();
      setSocket(null);
    };
  }, [socketUrl]);

  useEffect(() => {
    if (!socket || !user) return;

    const handleConnect = () => {
      socket.emit('join', { id: user.email, name: user.name });
    };

    if (socket.connected) {
      handleConnect();
    }

    socket.on('connect', handleConnect);
    return () => {
      socket.off('connect', handleConnect);
    };
  }, [socket, user]);

  return (
    <SocketContext.Provider value={{ 
      socket, 
      onlineCount, 
      invitation, 
      setInvitation,
      shortStrawInvite,
      setShortStrawInvite,
      spinBottleInvite,
      setSpinBottleInvite,
      brideBouquetInvite,
      setBrideBouquetInvite,
      wheelOfFortuneInvite,
      setWheelOfFortuneInvite,
      coinFlipInvite,
      setCoinFlipInvite,
      isWaitingForOpponent,
      setWaitingForOpponent,
      waitingOpponentName,
      setWaitingOpponentName,
      pendingMatchEvent,
      clearPendingMatchEvent,
      fetchOnlineUsers,
      findMatch,
      challengeUser,
      makeChoice,
      socketUrl,
      setSocketUrl
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
};
