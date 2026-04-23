import { Search, Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

import { Section, SectionLabel } from "./_shared";

export default function PrimitivesSection() {
  return (
    <Section title="4 · shadcn/ui Primitives">
      <div className="space-y-12">

        <div className="space-y-4">
          <SectionLabel>Button — All Variants</SectionLabel>
          <div className="flex flex-wrap gap-3">
            <Button>Default</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="link">Link</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="default">Default</Button>
            <Button size="lg">Large</Button>
            <Button size="icon"><Search className="h-4 w-4" /></Button>
            <Button disabled>Disabled</Button>
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Form Inputs</SectionLabel>
          <div className="grid grid-cols-2 gap-4 max-w-2xl">
            <div className="space-y-2">
              <label className="font-sans text-xs font-medium text-plum-300">Input</label>
              <Input placeholder="Search fragrances…" />
            </div>
            <div className="space-y-2">
              <label className="font-sans text-xs font-medium text-plum-300">Select</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Concentration" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="edt">EDT</SelectItem>
                  <SelectItem value="edp">EDP</SelectItem>
                  <SelectItem value="parfum">Parfum</SelectItem>
                  <SelectItem value="extrait">Extrait</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-2">
              <label className="font-sans text-xs font-medium text-plum-300">Textarea</label>
              <Textarea placeholder="Describe what you smell…" rows={3} />
            </div>
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Badge — All Variants</SectionLabel>
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="destructive">Destructive</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="ghost">Ghost</Badge>
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Card</SectionLabel>
          <Card className="max-w-sm">
            <CardHeader>
              <CardTitle className="font-display text-xl">Santal 33</CardTitle>
              <CardDescription>Le Labo · Eau de Parfum</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="font-sans text-sm text-plum-300">
                Violet, iris and ambrox. Warm and slightly smoky cedar opens into a clean musk.
              </p>
            </CardContent>
            <CardFooter className="flex justify-between">
              <span className="font-sans text-sm text-plum-400">Rating: 4.2/5</span>
              <Button size="sm">View</Button>
            </CardFooter>
          </Card>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Dialog</SectionLabel>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open Dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">Add to Collection</DialogTitle>
                <DialogDescription>
                  Choose how you want to track this fragrance in your collection.
                </DialogDescription>
              </DialogHeader>
              <div className="flex gap-3 pt-2">
                <Button className="flex-1">Owned</Button>
                <Button variant="outline" className="flex-1">Wishlist</Button>
                <Button variant="outline" className="flex-1">Tried</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Tabs</SectionLabel>
          <Tabs defaultValue="notes" className="max-w-lg">
            <TabsList>
              <TabsTrigger value="notes">Notes</TabsTrigger>
              <TabsTrigger value="accords">Accords</TabsTrigger>
              <TabsTrigger value="dupes">Dupes</TabsTrigger>
            </TabsList>
            <TabsContent value="notes" className="mt-4">
              <p className="font-sans text-sm text-plum-300">Top: Bergamot, Pink Pepper · Heart: Cedar, Violet · Base: Musk, Ambrox</p>
            </TabsContent>
            <TabsContent value="accords" className="mt-4">
              <p className="font-sans text-sm text-plum-300">Woody · Musky · Aromatic · Smoky</p>
            </TabsContent>
            <TabsContent value="dupes" className="mt-4">
              <p className="font-sans text-sm text-plum-300">12 dupes found · 3 community-approved · from 45 AED</p>
            </TabsContent>
          </Tabs>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Tooltip</SectionLabel>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon">
                <Heart className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add to wishlist</TooltipContent>
          </Tooltip>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Skeleton — Shimmer Variant</SectionLabel>
          <div className="max-w-sm space-y-3">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-14 rounded-full" />
            </div>
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Avatar</SectionLabel>
          <div className="flex gap-3">
            <Avatar>
              <AvatarFallback className="bg-plum-800 font-sans text-sm font-medium text-plum-200">
                RA
              </AvatarFallback>
            </Avatar>
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-plum-700 font-sans text-base font-semibold text-gold-400">
                JD
              </AvatarFallback>
            </Avatar>
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Pagination</SectionLabel>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious href="#" />
              </PaginationItem>
              <PaginationItem>
                <PaginationLink href="#">1</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationLink href="#" isActive>2</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationLink href="#">3</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext href="#" />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Breadcrumb</SectionLabel>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="#" className="font-sans text-sm text-plum-400 hover:text-plum-200">
                  Browse
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="#" className="font-sans text-sm text-plum-400 hover:text-plum-200">
                  Woody
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-sans text-sm text-plum-100">
                  Santal 33
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>Command Palette — Signature Moment #1</SectionLabel>
          <div className="max-w-lg rounded-xl border border-white/8 overflow-hidden">
            <Command className="rounded-xl">
              <CommandInput placeholder="Search fragrances, brands, notes…" />
              <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup heading="Fragrances">
                  <CommandItem>
                    <span className="font-sans text-sm text-plum-100">Aventus</span>
                    <span className="ml-2 font-sans text-xs text-plum-400">Creed · EDP</span>
                  </CommandItem>
                  <CommandItem>
                    <span className="font-sans text-sm text-plum-100">Sauvage</span>
                    <span className="ml-2 font-sans text-xs text-plum-400">Dior · EDT</span>
                  </CommandItem>
                  <CommandItem>
                    <span className="font-sans text-sm text-plum-100">Santal 33</span>
                    <span className="ml-2 font-sans text-xs text-plum-400">Le Labo · EDP</span>
                  </CommandItem>
                </CommandGroup>
              </CommandList>
            </Command>
          </div>
        </div>

      </div>
    </Section>
  );
}
