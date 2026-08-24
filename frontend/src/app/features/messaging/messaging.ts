import { CommonModule } from '@angular/common';
import { Component, computed, signal, OnInit, HostListener, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { FormsModule } from '@angular/forms';

export type ChannelType = 'whatsapp';
export type ConversationStatus = 'bot' | 'needs_review' | 'resolved';
export type MessageSender = 'customer' | 'bot' | 'agent';

export interface Message {
  id: number;
  sender: MessageSender;
  text: string;
  time: string;
}

export interface OrderSummary {
  code: string;
  status: string;
  items: { serviceName: string; quantity: number }[];
  createdAt: string;
}

export interface Conversation {
  id: number;
  customerName: string;
  customerPhone: string;
  avatarColor: string;
  channel: ChannelType;
  status: ConversationStatus;
  lastMessage: string;
  lastMessageTime: string;
  unread: number;
  messages: Message[];
  order: OrderSummary | null;
  totalOrders: number;
}

function generateConversations(): Conversation[] {
  return [
    {
      id: 1,
      customerName: 'Sarah Jenkins',
      customerPhone: '+52 55 1234 5678',
      avatarColor: '#11d4c4',
      channel: 'whatsapp',
      status: 'needs_review',
      lastMessage: 'Una de mis camisas llegó con una mancha que no tenía antes...',
      lastMessageTime: '10:45 AM',
      unread: 2,
      order: {
        code: 'ORD-0012',
        status: 'Empaquetado',
        items: [{ serviceName: 'Lavado', quantity: 3 }, { serviceName: 'Planchado', quantity: 2 }],
        createdAt: 'Hoy, 08:10 AM',
      },
      totalOrders: 4,
      messages: [
        { id: 1, sender: 'customer', text: 'Hola, quiero saber si mi pedido ya está listo', time: '10:30 AM' },
        { id: 2, sender: 'bot', text: 'Hola Sarah 👋 Tu orden ORD-0012 está en la etapa de Empaquetado. Te avisamos apenas esté lista para recoger.', time: '10:31 AM' },
        { id: 3, sender: 'customer', text: 'Una de mis camisas llegó con una mancha que no tenía antes, ¿pueden revisar por favor?', time: '10:45 AM' },
        { id: 4, sender: 'bot', text: 'Entiendo tu preocupación. Esto requiere revisión especial, el equipo te dará seguimiento pronto 🙂', time: '10:45 AM' },
      ],
    },
    {
      id: 2,
      customerName: 'Mark Thompson',
      customerPhone: '+52 55 9876 5432',
      avatarColor: '#6366f1',
      channel: 'whatsapp',
      status: 'bot',
      lastMessage: 'Perfecto, gracias por la info 🙌',
      lastMessageTime: '09:12 AM',
      unread: 0,
      order: {
        code: 'ORD-0015',
        status: 'Lavando',
        items: [{ serviceName: 'Lavado', quantity: 5 }],
        createdAt: 'Hoy, 09:00 AM',
      },
      totalOrders: 1,
      messages: [
        { id: 1, sender: 'customer', text: '¿Cuánto cuesta el servicio de solo lavado?', time: '09:10 AM' },
        { id: 2, sender: 'bot', text: 'El servicio de solo lavado tiene un costo de $45 MXN por kilo. ¿Deseas agendar una recolección?', time: '09:11 AM' },
        { id: 3, sender: 'customer', text: 'Perfecto, gracias por la info 🙌', time: '09:12 AM' },
      ],
    },
    {
      id: 3,
      customerName: 'Elena Rodríguez',
      customerPhone: '+52 33 4455 6677',
      avatarColor: '#f59e0b',
      channel: 'whatsapp',
      status: 'needs_review',
      lastMessage: 'Quiero hablar con una persona por favor',
      lastMessageTime: 'Ayer',
      unread: 1,
      order: null,
      totalOrders: 2,
      messages: [
        { id: 1, sender: 'customer', text: 'Necesito cambiar la dirección de entrega de mi pedido', time: 'Ayer, 4:20 PM' },
        { id: 2, sender: 'bot', text: 'Puedo ayudarte con dudas de precios y estado de pedidos, pero para cambios de dirección necesito que un asesor te ayude.', time: 'Ayer, 4:21 PM' },
        { id: 3, sender: 'customer', text: 'Quiero hablar con una persona por favor', time: 'Ayer, 4:22 PM' },
      ],
    },
    {
      id: 4,
      customerName: 'Carlos Ruiz',
      customerPhone: '+52 81 2233 4455',
      avatarColor: '#10b981',
      channel: 'whatsapp',
      status: 'resolved',
      lastMessage: '¡Gracias por el servicio tan rápido!',
      lastMessageTime: 'Ayer',
      unread: 0,
      order: {
        code: 'ORD-0009',
        status: 'Entregado',
        items: [{ serviceName: 'Lavado', quantity: 2 }, { serviceName: 'Planchado', quantity: 1 }],
        createdAt: 'Ayer, 11:00 AM',
      },
      totalOrders: 7,
      messages: [
        { id: 1, sender: 'bot', text: 'Hola Carlos, tu orden ORD-0009 ya está lista para recoger en nuestra sucursal principal.', time: 'Ayer, 3:00 PM' },
        { id: 2, sender: 'customer', text: '¡Gracias por el servicio tan rápido!', time: 'Ayer, 3:05 PM' },
      ],
    },
  ];
}

@Component({
  selector: 'app-messaging',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './messaging.html',
  styleUrl: './messaging.scss',
})
export class Messaging implements OnInit, AfterViewChecked {

  @ViewChild('messagesEl') messagesEl?: ElementRef<HTMLDivElement>;
  private shouldScroll = false;

  conversations = signal<Conversation[]>([]);
  activeConversationId = signal<number | null>(null);
  filterTab = signal<'all' | 'pending'>('all');
  draftMessage = signal('');

  // Vista móvil: controla si se muestra la lista o el chat activo
  isMobile = signal(false);
  mobileShowChat = signal(false);

  @HostListener('window:resize')
  onResize() { this.checkMobile(); }

  checkMobile() { this.isMobile.set(window.innerWidth < 900); }

  ngOnInit() {
    const data = generateConversations();
    this.conversations.set(data);
    this.activeConversationId.set(data[0]?.id ?? null);
    this.checkMobile();
    this.shouldScroll = true;
  }

  ngAfterViewChecked() {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  private scrollToBottom(): void {
    const el = this.messagesEl?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }

  // ── Listas derivadas ──────────────────────────────
  pendingConversations = computed(() =>
    this.conversations().filter(c => c.status === 'needs_review')
  );

  visibleConversations = computed(() => {
    const list = this.conversations();
    if (this.filterTab() === 'pending') {
      return list.filter(c => c.status === 'needs_review');
    }
    return list;
  });

  activeConversation = computed(() =>
    this.conversations().find(c => c.id === this.activeConversationId()) ?? null
  );

  pendingCount = computed(() => this.pendingConversations().length);

  // ── Acciones ──────────────────────────────────────
  selectConversation(id: number) {
    this.activeConversationId.set(id);
    this.conversations.update(list =>
      list.map(c => c.id === id ? { ...c, unread: 0 } : c)
    );
    if (this.isMobile()) this.mobileShowChat.set(true);
    this.shouldScroll = true;
  }

  backToList() {
    this.mobileShowChat.set(false);
  }

  sendMessage() {
    const text = this.draftMessage().trim();
    const conv = this.activeConversation();
    if (!text || !conv) return;

    const newMsg: Message = {
      id: conv.messages.length + 1,
      sender: 'agent',
      text,
      time: this.formatNow(),
    };

    this.conversations.update(list =>
      list.map(c => c.id === conv.id
        ? { ...c, messages: [...c.messages, newMsg], lastMessage: text, lastMessageTime: newMsg.time, status: 'resolved' as ConversationStatus }
        : c
      )
    );
    this.draftMessage.set('');
    this.shouldScroll = true;
  }

  markResolved(id: number) {
    this.conversations.update(list =>
      list.map(c => c.id === id ? { ...c, status: 'resolved' as ConversationStatus } : c)
    );
  }

  private formatNow(): string {
    const d = new Date();
    return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  }

  // ── Helpers de vista ──────────────────────────────
  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  statusLabel(status: ConversationStatus): string {
    const map: Record<ConversationStatus, string> = {
      bot: 'Bot atendiendo',
      needs_review: 'Requiere atención',
      resolved: 'Resuelto',
    };
    return map[status];
  }
}