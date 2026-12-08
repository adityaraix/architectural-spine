import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Lock,
  History,
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  Calendar,
  Info,
} from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface LeaveBalance {
  id: string;
  type: string;
  total: number;
  used: number;
  pending: number;
  available: number;
  accrued: number;
  color: string;
}

interface LeaveTransaction {
  id: string;
  date: string;
  type: 'accrual' | 'used' | 'locked' | 'unlocked' | 'adjustment';
  leaveType: string;
  amount: number;
  balance: number;
  description: string;
  status?: 'pending' | 'approved' | 'rejected';
}

const mockBalances: LeaveBalance[] = [
  { id: '1', type: 'Annual Leave', total: 20, used: 5, pending: 2, available: 13, accrued: 20, color: 'primary' },
  { id: '2', type: 'Sick Leave', total: 12, used: 3, pending: 0, available: 9, accrued: 12, color: 'warning' },
  { id: '3', type: 'Personal Leave', total: 5, used: 1, pending: 1, available: 3, accrued: 5, color: 'secondary' },
  { id: '4', type: 'Comp Off', total: 3, used: 0, pending: 0, available: 3, accrued: 3, color: 'success' },
];

const mockTransactions: LeaveTransaction[] = [
  { id: '1', date: '2026-01-01', type: 'accrual', leaveType: 'Annual Leave', amount: 1.67, balance: 20, description: 'Monthly accrual for January' },
  { id: '2', date: '2026-01-05', type: 'locked', leaveType: 'Annual Leave', amount: -2, balance: 18, description: 'Leave request pending approval', status: 'pending' },
  { id: '3', date: '2026-01-03', type: 'used', leaveType: 'Sick Leave', amount: -1, balance: 11, description: 'Sick day - Medical checkup', status: 'approved' },
  { id: '4', date: '2025-12-01', type: 'accrual', leaveType: 'Annual Leave', amount: 1.67, balance: 18.33, description: 'Monthly accrual for December' },
  { id: '5', date: '2025-12-15', type: 'used', leaveType: 'Annual Leave', amount: -3, balance: 15.33, description: 'Year-end vacation', status: 'approved' },
  { id: '6', date: '2025-11-28', type: 'adjustment', leaveType: 'Comp Off', amount: 1, balance: 3, description: 'Overtime compensation - Project deadline' },
  { id: '7', date: '2025-11-01', type: 'accrual', leaveType: 'Annual Leave', amount: 1.67, balance: 18.33, description: 'Monthly accrual for November' },
];

const transactionTypeConfig = {
  accrual: { icon: ArrowUpRight, label: 'Credit', color: 'text-success', bgColor: 'bg-success/10' },
  used: { icon: ArrowDownLeft, label: 'Debit', color: 'text-destructive', bgColor: 'bg-destructive/10' },
  locked: { icon: Lock, label: 'Locked', color: 'text-warning', bgColor: 'bg-warning/10' },
  unlocked: { icon: Lock, label: 'Unlocked', color: 'text-primary', bgColor: 'bg-primary/10' },
  adjustment: { icon: TrendingUp, label: 'Adjustment', color: 'text-secondary', bgColor: 'bg-secondary/10' },
};

interface LeaveWalletProps {
  onApplyLeave?: () => void;
}

export function LeaveWallet({ onApplyLeave }: LeaveWalletProps) {
  const [selectedBalance, setSelectedBalance] = useState<LeaveBalance | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  const totalAvailable = mockBalances.reduce((sum, b) => sum + b.available, 0);
  const totalPending = mockBalances.reduce((sum, b) => sum + b.pending, 0);

  return (
    <Card className="border border-border/50 shadow-card overflow-hidden">
      <CardHeader className="pb-4 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary to-secondary shadow-glow-teal">
              <Wallet className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <CardTitle className="text-lg font-heading">Leave Wallet</CardTitle>
              <p className="text-sm text-muted-foreground">Your leave balance ledger</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold font-heading text-primary">{totalAvailable}</p>
            <p className="text-xs text-muted-foreground">Days Available</p>
            {totalPending > 0 && (
              <Badge variant="outline" className="mt-1 gap-1 badge-pending">
                <Lock className="w-3 h-3" />
                {totalPending} Locked
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-2 rounded-none border-b border-border bg-transparent h-12">
            <TabsTrigger 
              value="overview" 
              className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Balances
            </TabsTrigger>
            <TabsTrigger 
              value="history" 
              className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none"
            >
              <History className="w-4 h-4 mr-2" />
              Transactions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="m-0 p-4 space-y-3">
            {mockBalances.map((balance, index) => (
              <motion.div
                key={balance.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={cn(
                  "p-4 rounded-xl border border-border/50 bg-gradient-to-r from-card to-muted/20 cursor-pointer transition-all hover:shadow-md",
                  selectedBalance?.id === balance.id && "ring-2 ring-primary/50"
                )}
                onClick={() => setSelectedBalance(balance)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "w-3 h-3 rounded-full",
                      balance.color === 'primary' && "bg-primary",
                      balance.color === 'warning' && "bg-warning",
                      balance.color === 'secondary' && "bg-secondary",
                      balance.color === 'success' && "bg-success"
                    )} />
                    <span className="font-medium text-sm">{balance.type}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold font-heading text-foreground">
                      {balance.available}
                    </span>
                    <span className="text-xs text-muted-foreground">/ {balance.total}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>

                <Progress 
                  value={(balance.used / balance.total) * 100} 
                  className="h-2 mb-3"
                />

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-4">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="flex items-center gap-1 text-success">
                          <TrendingUp className="w-3 h-3" />
                          +{balance.accrued} accrued
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>Total days accrued this year</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="flex items-center gap-1 text-destructive">
                          <TrendingDown className="w-3 h-3" />
                          -{balance.used} used
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>Days consumed this year</TooltipContent>
                    </Tooltip>
                  </div>
                  {balance.pending > 0 && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="flex items-center gap-1 text-warning">
                          <Lock className="w-3 h-3" />
                          -{balance.pending} locked
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>Days locked in pending requests</TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </motion.div>
            ))}

            {onApplyLeave && (
              <Button 
                onClick={onApplyLeave}
                className="w-full mt-4 bg-gradient-to-r from-primary to-primary/80 shadow-glow-teal"
              >
                Apply for Leave
              </Button>
            )}
          </TabsContent>

          <TabsContent value="history" className="m-0 p-0">
            <div className="divide-y divide-border/50">
              {mockTransactions.map((transaction, index) => {
                const config = transactionTypeConfig[transaction.type];
                const Icon = config.icon;
                
                return (
                  <motion.div
                    key={transaction.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-4 hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn("p-2 rounded-lg", config.bgColor)}>
                        <Icon className={cn("w-4 h-4", config.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium text-sm truncate">
                            {transaction.description}
                          </p>
                          <span className={cn(
                            "font-bold text-sm whitespace-nowrap",
                            transaction.amount > 0 ? "text-success" : "text-destructive"
                          )}>
                            {transaction.amount > 0 ? '+' : ''}{transaction.amount} days
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-[10px] h-5">
                            {transaction.leaveType}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(transaction.date), 'MMM d, yyyy')}
                          </span>
                          {transaction.status && (
                            <Badge 
                              className={cn(
                                "text-[10px] h-5",
                                transaction.status === 'approved' && "badge-approved",
                                transaction.status === 'pending' && "badge-pending",
                                transaction.status === 'rejected' && "badge-rejected"
                              )}
                            >
                              {transaction.status}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 ml-11 text-xs text-muted-foreground">
                      Balance after: <span className="font-medium text-foreground">{transaction.balance} days</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
