import CartLogo from "../../assets/CartLogo.png"

type LogoProps = {
  className: string
}

export const Logo = ({className}: Readonly<LogoProps>) => {
  return(
    <img src={CartLogo} alt="Logo" className={className}/>
  )
}