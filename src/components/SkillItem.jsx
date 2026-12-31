export default function SkillItem({ item: [name, Icon, color] }) {
  return <li className="skill-chip" style={{'--brand': color || '#' + Icon.hex}}>
    {typeof Icon === 'string'
      ? <img draggable="false" className={name === 'GitHub' ? 'github-mark' : undefined}
          src={'/images/skills/' + Icon + '.svg'} alt=""/>
      : Icon.path
        ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={Icon.path}/></svg>
        : <Icon strokeWidth={1.65} aria-hidden="true"/>}
    {name}
  </li>;
}
