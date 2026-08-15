import { createContext, useState, useContext, type ReactNode } from 'react';

type BalanceContextType = {
    balance: number;
    setBalance: React.Dispatch<React.SetStateAction<number>>;
    deposit: (amount: number) => void;
    withdraw: (amount: number) => void;
};

const BalanceContext = createContext<BalanceContextType | undefined>(undefined);

export const BalanceProvider = ({ children }: { children: ReactNode }) => {
    const [balance, setBalance] = useState<number>(() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) return 0;

        try {
            const user = JSON.parse(storedUser);
            return Number(user.balance || 0);
        } catch {
            return 0;
        }
    });

    const deposit = (amount: number) => setBalance(prev => prev + amount);
    const withdraw = (amount: number) => setBalance(prev => (prev >= amount ? prev - amount : prev));

    return (
        <BalanceContext.Provider value={{ balance, setBalance, deposit, withdraw }}>
            {children}
        </BalanceContext.Provider>
    );
};

export const useBalance = () => {
    const context = useContext(BalanceContext);
    if (context === undefined) {
        throw new Error('useBalance must be used within a BalanceProvider');
    }
    return context;
};
