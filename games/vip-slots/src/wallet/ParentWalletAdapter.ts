import type { WalletBalance, WalletTransaction } from '../types/slot';
import type { GameWalletAdapter, DebitStakeParams, CreditWinParams, RefundOnErrorParams } from './GameWalletAdapter';
const id = (p:string) => p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
export class ParentWalletAdapter implements GameWalletAdapter {
  private balance = 0;
  private history: WalletTransaction[] = [];
  private done = new Map<string,WalletTransaction>();
  setHostBalance(v:number) { if(Number.isFinite(v)&&v>=0) this.balance=Math.round(v*100)/100; }
  private send(delta:number,roundId?:string,gameId?:string) { if(window.parent!==window&&delta) window.parent.postMessage({type:'GAME_BALANCE_DELTA',delta,roundId,gameId},window.location.origin); }
  async getBalance():Promise<WalletBalance> { return {available:this.balance,currencyLabel:'₴ ГРИВНІ',isDemoMode:false}; }
  async debitStake(p:DebitStakeParams):Promise<WalletTransaction> {
    const old=this.done.get(p.idempotencyKey); if(old)return old;
    if(!Number.isFinite(p.amount)||p.amount<=0||this.balance<p.amount) throw new Error('Недостатньо ігрових грошей.');
    const before=this.balance; this.balance=Math.round((before-p.amount)*100)/100;
    const tx:WalletTransaction={id:id('DEB'),idempotencyKey:p.idempotencyKey,type:'DEBIT_STAKE',gameId:p.gameId,roundId:p.roundId,amount:p.amount,balanceBefore:before,balanceAfter:this.balance,timestamp:Date.now(),description:p.description??'Ставка',status:'COMPLETED'};
    this.history.unshift(tx);this.done.set(p.idempotencyKey,tx);this.send(-p.amount,p.roundId,p.gameId);return tx;
  }
  async creditWin(p:CreditWinParams):Promise<WalletTransaction> {
    const old=this.done.get(p.idempotencyKey);if(old)return old;
    if(!Number.isFinite(p.amount)||p.amount<0)throw new Error('Некоректний виграш.');
    const before=this.balance;this.balance=Math.round((before+p.amount)*100)/100;
    const tx:WalletTransaction={id:id('CRD'),idempotencyKey:p.idempotencyKey,type:'CREDIT_WIN',gameId:p.gameId,roundId:p.roundId,amount:p.amount,balanceBefore:before,balanceAfter:this.balance,timestamp:Date.now(),description:p.description??'Виграш',status:'COMPLETED'};
    this.history.unshift(tx);this.done.set(p.idempotencyKey,tx);this.send(p.amount,p.roundId,p.gameId);return tx;
  }
  async refundOnError(p:RefundOnErrorParams):Promise<WalletTransaction> {
    const old=this.done.get(p.idempotencyKey);if(old)return old;
    const before=this.balance;this.balance=Math.round((before+p.amount)*100)/100;
    const tx:WalletTransaction={id:id('REF'),idempotencyKey:p.idempotencyKey,type:'REFUND_ERROR',gameId:p.gameId,roundId:p.roundId,amount:p.amount,balanceBefore:before,balanceAfter:this.balance,timestamp:Date.now(),description:p.reason,status:'ROLLED_BACK'};
    this.history.unshift(tx);this.done.set(p.idempotencyKey,tx);this.send(p.amount);return tx;
  }
  async getHistory(limit=50):Promise<WalletTransaction[]> { return this.history.slice(0,limit); }
}