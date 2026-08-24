interface StatCard {
    label: string;
    value: string;
    change: string;
    positive: boolean;
    icon: string;
    color: string;
    bgColor: string;
}

interface Order {
    id: string;
    customer: string;
    service: string;
    status: 'in-progress' | 'completed' | 'pending' | 'ready';
    amount: string;
    time: string;
}

interface ActivityItem {
    message: string;
    bold: string;
    time: string;
    color: string;
}
