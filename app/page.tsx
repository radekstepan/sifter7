import { fetchInitialData } from './actions';
import SifterOS from '@/components/SifterOS';

export default async function Page() {
  const data = await fetchInitialData();
  const skipAuth = process.env.SKIP_AUTH === 'true';
  const devUserId = process.env.DEV_USER_ID || 'Dev';
  
  return (
    <SifterOS 
      initialTasks={data.tasks} 
      initialProjects={data.projects} 
      initialPeople={data.people} 
      skipAuth={skipAuth}
      devUserId={devUserId}
    />
  );
}
