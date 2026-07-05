import { Fragment, useState, useEffect } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { LoaderCircle, Link as LinkIcon, X } from "lucide-react";

export default function ShareModal({ isOpen, selectedFile, onClose, onSubmit }) {
  const [expiresHours, setExpiresHours] = useState(24);
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setExpiresHours(24);
      setPassword("");
      setPending(false);
    }
  }, [isOpen]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedFile) return;

    setPending(true);
    try {
      await onSubmit({ expiresHours, password });
      onClose();
    } finally {
      setPending(false);
    }
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#16161e] p-6 shadow-2xl">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <Dialog.Title className="text-lg font-semibold text-white">
                      Create secure share link
                    </Dialog.Title>
                    <p className="mt-1 text-sm text-white/40">
                      {selectedFile?.file_name}
                    </p>
                  </div>
                  <button
                    className="rounded-lg border border-white/[0.08] bg-white/[0.04] p-2 text-white/40 transition-colors hover:bg-white/[0.08] hover:text-white"
                    onClick={onClose}
                    type="button"
                  >
                    <X size={16} />
                  </button>
                </div>

                <form className="space-y-4" onSubmit={handleSubmit}>
                  <label className="block text-sm">
                    <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-white/40">
                      Link expiry
                    </span>
                    <select
                      className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#6c5ce7]/40 focus:ring-1 focus:ring-[#6c5ce7]/20"
                      value={expiresHours}
                      onChange={(e) => setExpiresHours(Number(e.target.value))}
                    >
                      <option value={24}>24 hours</option>
                      <option value={72}>3 days</option>
                      <option value={168}>7 days</option>
                    </select>
                  </label>

                  <label className="block text-sm">
                    <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-white/40">
                      Optional password
                    </span>
                    <input
                      className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#6c5ce7]/40 focus:ring-1 focus:ring-[#6c5ce7]/20"
                      type="text"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Leave blank for no password"
                    />
                  </label>

                  <button
                    className="btn-ripple inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6c5ce7] to-[#5a4dd1] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6c5ce7]/20 transition-all hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
                    type="submit"
                    disabled={pending}
                  >
                    {pending ? (
                      <LoaderCircle className="animate-spin" size={16} />
                    ) : (
                      <LinkIcon size={16} />
                    )}
                    Create link
                  </button>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
