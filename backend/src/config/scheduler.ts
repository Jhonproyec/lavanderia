import{Queue, Worker} from 'bullmq'
import { config } from "@/config/env";
import { logger } from './logger';
import { cleanupExpiredRefreshTokens } from '@/jobs/cleanuprefreshtokens';
import { runSubscriptionTransitions } from '@/jobs/subscriptionTransitions';


const connection = {
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
};
 
const maintenanceQueue = new Queue('maintenance', { connection });

// Se registran los jobs recurrentes: corren 1 vez al día
export async function scheduleMaintenanceJobs():Promise<void>{
    await maintenanceQueue.add('cleanup-refresh-tokens', {}, {
        repeat: {pattern: '0 3 * * *'}, //Todos los días a las 3AM
        removeOnComplete: true, 
        removeOnFail: 50,
    });

    await maintenanceQueue.add( 
        'subscription-transitions',
        {},
        {
            repeat: {pattern: '0 2 * * *'},//todos los días a ls 2AM
            removeOnComplete: true, 
            removeOnFail: 50,
        }
    );

    logger.info('Jobs de mantenimiento programados (limpieza de tokens, transicions de suscripciones)');
}


// El worker que ejecuta el job cuando le toca correr
export const maintenanceWorker = new Worker(
  'maintenance',
  async job => {
    if (job.name === 'cleanup-refresh-tokens') {
      return cleanupExpiredRefreshTokens();
    }
    if (job.name === 'subscription-transitions') {
      return runSubscriptionTransitions();
    }
    logger.warn(`Job desconocido recibido: ${job.name}`);
    return null;
  },
  { connection }
);

maintenanceWorker.on('failed', (job, err) => {
    logger.error(`Job de mantenimiento falló: ${job?.name}`, err);
})
 