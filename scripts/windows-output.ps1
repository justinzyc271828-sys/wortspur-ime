# Keep signed builds in separate folders. A matching installer is also the uninstall receipt.
$variant=$env:WORTSPUR_WINDOWS_VARIANT
if(!$variant){$variant='0.4.1'}
$Out=Join-Path $Root "out\windows-$variant"
if($variant -ceq '0.3.0-audit'){$Out=Join-Path $Root 'build\windows-0.3.0-audit'}
if($variant -ceq '0.4.1'){
    $WortspurInstallName='Wortspur 0.4.1'
    $cls='{741C54A1-21AF-4EF7-9660-528077D4D9FA}'
    $tipProfile='{877EE239-136A-497F-A651-A42BB8E7EC60}'
}elseif($variant -ceq '0.4.0'){
    $WortspurInstallName='Wortspur 0.4.0'
    $cls='{160C3ED3-D0B4-4EA2-8A71-087361D6BCD4}'
    $tipProfile='{0CAA25EB-B1E0-46C0-A4D3-0F0BF9192A9E}'
}elseif($variant -cmatch '^0\.3\.[1-4]$'){
    # Archived local builds supply their own identity. They cannot be rebuilt here.
    $receipt=Get-Content -Raw -LiteralPath (Join-Path $Root "release\windows-$variant.json") | ConvertFrom-Json
    if($receipt.version -cne $variant){throw 'Archived identity mismatch'}
    $WortspurInstallName="Wortspur $variant"
    $cls=([guid]$receipt.class).ToString('B').ToUpperInvariant()
    $tipProfile=([guid]$receipt.profile).ToString('B').ToUpperInvariant()
}elseif($variant -cmatch '^0\.3\.0(?:-[a-z0-9]+)?$'){
    $WortspurInstallName='Wortspur 0.3.0'
    $cls='{1C665F4B-8F4B-431A-A79C-6A2CC1871AA1}'
    $tipProfile='{AC3EC529-B9B0-4FD4-AB48-7BAE09E17627}'
}elseif($variant -eq '0.2.6'){
    $WortspurInstallName='Wortspur 0.2.6'
    $cls='{1770E279-B491-4E0B-ABF7-8B9965292496}'
    $tipProfile='{A36AE848-AD77-44E0-B619-077CFD35B75D}'
}else{throw 'This build needs a separate reviewed identity.'}
