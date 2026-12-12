<?php
// php tests/look_alias_test.php : old and loose look names must land on the right look.
define('_JEXEC', 1);
spl_autoload_register(static function ($c) {
    if (strpos($c, 'Joomla\\') === 0) {
        $p = strrpos($c, '\\');
        $kind = substr($c, -5) === 'Trait' ? 'trait' : 'interface';
        eval('namespace ' . substr($c, 0, $p) . '; ' . $kind . ' ' . substr($c, $p + 1) . ' {}');
    }
});
require __DIR__ . '/../src/Helper/TidewrackHelper.php';
$H = 'ChaoticFishDesign\\Module\\Tidewrack\\Site\\Helper\\TidewrackHelper';
$cases = [
    ['chaos', 'cleanchaos'], ['chaotic', 'cleanchaos'], ['Chaotic', 'cleanchaos'], [' CHAOS ', 'cleanchaos'],
    ['clean', 'cleanchaos'], ['Clean Chaos', 'cleanchaos'], ['clean-chaos', 'cleanchaos'], ['clean_chaos', 'cleanchaos'],
    ['cleanchaos', 'cleanchaos'], ['appropriate', 'appropriatechaos'], ['Appropriate Chaos', 'appropriatechaos'],
    ['appropriate-chaos', 'appropriatechaos'], ['appropriatechaos', 'appropriatechaos'], ['standard', 'standard'],
    ['', 'standard'], ['default', 'standard'], ['neon', 'standard'], [null, 'standard'], [0, 'standard'], [false, 'standard'],
];
$bad = 0;
foreach ($cases as [$in, $want]) {
    $got = $H::look($in);
    if ($got !== $want) {
        $bad++;
        echo 'FAIL ' . var_export($in, true) . " gave $got, wanted $want\n";
    }
}
echo $bad ? "Look aliases: $bad failed\n" : 'Look aliases: all ' . count($cases) . " pass\n";
exit($bad ? 1 : 0);
