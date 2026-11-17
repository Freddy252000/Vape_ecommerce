import { useConfirmStore } from '@/store/confirmStore';
import { Modal } from './Modal';

export function ConfirmHost() {
  const req = useConfirmStore((s) => s.request);
  const settle = useConfirmStore((s) => s.settle);
  return (
    <Modal open={!!req} onClose={() => settle(false)} title={req?.title} className="sm:max-w-md">
      {req?.body && <p className="mb-6 text-fg-2">{req.body}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button className="btn btn-md btn-outline" onClick={() => settle(false)}>{req?.cancelLabel ?? 'Keep it'}</button>
        <button className={`btn btn-md ${req?.tone === 'danger' ? 'btn-danger' : 'btn-grape'}`} onClick={() => settle(true)}>{req?.confirmLabel ?? 'Confirm'}</button>
      </div>
    </Modal>
  );
}
