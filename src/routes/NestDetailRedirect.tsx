import { Navigate, useParams } from 'react-router-dom';
import { routes } from './paths';

export default function NestDetailRedirect() {
  const { nestId } = useParams<{ nestId: string }>();
  return <Navigate to={routes.nests} state={{ openDetailNestId: nestId }} replace />;
}
