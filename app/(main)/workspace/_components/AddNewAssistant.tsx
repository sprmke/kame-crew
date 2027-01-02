import React, { useContext, useState } from 'react';

import Image from 'next/image';

import { toast } from 'sonner';
import { Plus, X } from 'lucide-react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ModelSelector } from '@/components/common/model-selector';
import { PricingModal } from '@/components/common/pricing-modal';
import { Input } from '@/components/ui/input';
import { RichTextEditor } from '@/components/common/rich-text-editor';
import { missingCompanionMessage } from '@/lib/missing-companion-fields';

import { aiAssistantsList } from '@/services/AiAssistantsList';
import { aiModelOptions, DEFAULT_AI_MODEL_ID } from '@/services/AiModelOptions';
import { normalizeAssistantText } from '@/lib/text';

import AssistantAvatar from '@/app/(main)/workspace/_components/AssistantAvatar';

import { api } from '@/convex/_generated/api';
import { useMutation } from 'convex/react';

import { AuthContext } from '@/context/AuthContext';

import { AiAssistant } from '@/app/(main)/types';

const DEFAULT_ASSISTANT = {
  image: '/bug-fixer.avif',
  name: '',
  title: '',
  instruction: '',
  id: '',
  sampleQuestions: [],
  userInstruction: '',
  aiModelId: DEFAULT_AI_MODEL_ID,
} as unknown as AiAssistant;

function AddNewAssistant({
  children,
  onAddAssistant,
}: {
  children: React.ReactNode;
  onAddAssistant: () => void;
}) {
  const { user } = useContext(AuthContext);

  const addAssistants = useMutation(api.userAiAssistants.addAssistants);

  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssistant, setSelectedAssistant] =
    useState<AiAssistant>(DEFAULT_ASSISTANT);

  const {
    id,
    userInstruction,
    aiModelId = DEFAULT_AI_MODEL_ID,
    image,
  } = selectedAssistant ?? {};

  const filteredAssistants = aiAssistantsList.filter(
    (assistant) =>
      assistant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      assistant.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const onHandleInputChange = (key: string, value: string) => {
    setSelectedAssistant((prevAssistantInfo) => ({
      ...prevAssistantInfo,
      [key]: value,
    }));
  };

  const addAssistant = async () => {
    if (!user?._id) return;

    const missingMessage = missingCompanionMessage(selectedAssistant);
    if (missingMessage) {
      toast.error(missingMessage);
      return;
    }

    setIsLoading(true);
    const normalized = normalizeAssistantText(selectedAssistant);
    await addAssistants({
      aiAssistants: [
        {
          ...normalized,
          id: crypto.randomUUID(),
          userId: user._id,
          aiModelId: aiModelId ?? DEFAULT_AI_MODEL_ID,
        },
      ],
    });

    setSelectedAssistant(DEFAULT_ASSISTANT);
    setSearchQuery('');
    setIsLoading(false);
    setOpen(false);
    toast.success(`Added ${normalized.name} as a new companion`);
    onAddAssistant();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-[min(94vw,72rem)] gap-0 p-0 [&>button]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between gap-4 space-y-0 border-b border-border/40 px-7 py-5">
          <DialogTitle className="text-xl">Add Companion</DialogTitle>
          <DialogDescription className="sr-only">
            Choose a suggested companion or start from scratch.
          </DialogDescription>
          <DialogClose asChild>
            <button
              type="button"
              aria-label="Close"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" />
            </button>
          </DialogClose>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-0 md:grid-cols-[minmax(0,280px)_1fr]">
          <aside className="flex flex-col gap-4 border-border/40 px-6 py-5 md:border-r md:py-7">
            <Button
              variant="outline"
              size="sm"
              className="h-11 w-full rounded-xl"
              onClick={() => setSelectedAssistant(DEFAULT_ASSISTANT)}
            >
              <Plus className="h-4 w-4" />
              Start from scratch
            </Button>
            <Input
              placeholder="Search companions"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <div className="flex max-h-[min(58vh,520px)] flex-col gap-1.5 overflow-y-auto pr-1 scrollbar-hide">
              {filteredAssistants.map((assistant, index) => {
                const isSelected = selectedAssistant?.title === assistant.title;
                return (
                  <button
                    type="button"
                    className={cn(
                      'flex min-h-[60px] cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted/70',
                      isSelected && 'bg-muted ring-1 ring-border/60'
                    )}
                    key={index}
                    onClick={() =>
                      setSelectedAssistant(assistant as unknown as AiAssistant)
                    }
                  >
                    <Image
                      src={assistant.image}
                      width={44}
                      height={44}
                      alt={assistant.name}
                      className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-border/40"
                    />
                    <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
                      {assistant.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="flex flex-col gap-7 px-7 py-6 md:py-7">
            <div className="flex gap-6">
              <AssistantAvatar
                selectedImage={image}
                onAvatarSelect={(image) => onHandleInputChange('image', image)}
              >
                <Image
                  src={image}
                  alt="companion"
                  width={100}
                  height={100}
                  className="h-[100px] w-[100px] shrink-0 cursor-pointer rounded-2xl object-cover ring-2 ring-primary/15 transition-opacity hover:opacity-80"
                />
              </AssistantAvatar>
              <div className="flex w-full min-w-0 flex-col gap-4">
                <Input
                  className="h-11"
                  placeholder="Companion name"
                  value={selectedAssistant?.name}
                  onChange={(event) =>
                    onHandleInputChange('name', event.target.value)
                  }
                />
                <Input
                  className="h-11"
                  placeholder="Companion title"
                  value={selectedAssistant?.title}
                  onChange={(event) =>
                    onHandleInputChange('title', event.target.value)
                  }
                />
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Model
              </p>
              <ModelSelector
                value={aiModelId ?? aiModelOptions[0]?.id}
                onValueChange={(value) =>
                  onHandleInputChange('aiModelId', value)
                }
                onUpgradeClick={() => setPricingOpen(true)}
              />
              <PricingModal open={pricingOpen} onOpenChange={setPricingOpen} />
            </div>

            <div className="flex flex-1 flex-col space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Instructions
              </p>
              <RichTextEditor
                disabled={!!id}
                placeholder="Add instructions for this companion"
                minHeight="240px"
                value={userInstruction}
                onChange={(html) =>
                  onHandleInputChange('userInstruction', html)
                }
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-border/40 pt-5">
              <DialogClose asChild>
                <Button
                  variant="secondary"
                  className="min-w-[100px] rounded-xl"
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button
                loading={isLoading}
                loadingText="Adding…"
                onClick={addAssistant}
                className="min-w-[140px] rounded-xl shadow-soft"
              >
                Add Companion
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AddNewAssistant;
