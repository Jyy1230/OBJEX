import Image from "next/image";
/** The doorway is the first letter, never an additional icon beside the wordmark. */
export function Logo({className="", decorative=false}: {className?:string;decorative?:boolean}) {
 return <Image src="/logo.svg" alt={decorative?"":"ruang."} width={858} height={237} unoptimized className={`brand-logo ${className}`} />;
}
