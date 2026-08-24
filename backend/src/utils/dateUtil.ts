/**
 * Utilidades de fecha que evitan el bug de zona siempre se trabaja con los componentes LOCALES
 * (getFullYear/getMonth/getDate, SIN "UTC") como la fuente de verdad
 * de "qué día es hoy", y se usa Date.UTC(...) solo para construir el
 * resultado de forma segura de guardar/comparar.
 */

export function addDaysUTC(date: Date, days: number):Date{
    return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

// Suma (o resta) meses a una fecha, en UTC medianoche
export function addMonthsUTC(date: Date, months: number):Date{
    return new Date(Date.UTC(date.getFullYear(), date.getMonth() + months, date.getDate()));
}

export function todayUTC():Date{
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

// diferencia en dias completos entre dos fechas
export function diffInDays(a: Date, b: Date):number{
    const MS_PER_DAY = 24*60*60*1000;
    return Math.round((b.getTime() - a.getTime()) / MS_PER_DAY);
}

